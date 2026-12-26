// Runs active matches: the phase loop (sim → pick → play → sim …) in server memory.
// Sanity holds the match state and broadcasts every change to clients; this module decides when
// phases change and writes each change as one patch.
//
// A match only runs while someone watches it (tasks.md, task 20). It's loaded when a client opens its
// stream (or sends a pick/play), and stops STOP_WHEN_UNWATCHED_MS after the last viewer leaves.
// On resume, the current phase restarts with its full duration. Missed time is never caught up.
import { client, getMatch } from '../sanity.ts'
import type { Match } from '../shared/sanity.types.ts'
import { matchPhases, matchStates } from '../shared/constants.ts'
import { createInitialWorldState, createSim, shuffle } from '../shared/sim/index.ts'
import type { SimInput, SimResult } from '../shared/sim/index.ts'
import { toSimConfig, toSimQueuedEvents, toSimWorldState, toWorldState } from '../shared/matchSim.ts'
import type { MatchConfig, MatchSetup } from '../shared/matchSim.ts'
import { loadMapTerrain } from '../mapTerrain.ts'
import { loadMatchSetup } from './content.ts'
import { computeScore } from './score.ts'

// How long a match keeps running after its last viewer disconnects, so a page reload doesn't stop it
const STOP_WHEN_UNWATCHED_MS = 30_000

// An error with the HTTP status the request should fail with
export class GameError extends Error {
	status: number
	constructor(status: number, message: string) {
		super(message)
		this.status = status
	}
}

type Phase = NonNullable<Match['phase']>

type RunningMatch = {
	matchId: string
	setup: MatchSetup
	phaseTimer?: ReturnType<typeof setTimeout>
	simResult?: Promise<SimResult> // the current sim phase's outcome, computed as the phase starts
	queue: Promise<void> // phase changes, one at a time
	stopped: boolean
}

const running = new Map<string, RunningMatch>()
const pending = new Map<string, Promise<RunningMatch | null>>() // being started or resumed
const viewers = new Map<string, number>() // open streams per match
const stopTimers = new Map<string, ReturnType<typeof setTimeout>>()

// --- Public API -----------------------------------------------------------------------------

// Starts a match from the lobby: loads its config, cards and map, builds the initial world and
// begins the first sim phase. Only players can start it.
export const startMatch = async (matchId: string, userId: string) => {
	if (running.has(matchId) || pending.has(matchId)) {
		throw new GameError(409, 'The match has already started')
	}
	const start = begin(matchId, userId)
	pending.set(matchId, start)
	try {
		await start
	} finally {
		pending.delete(matchId)
	}
	scheduleStopIfUnwatched(matchId)
}

// Makes sure an active match is running (resuming it if needed) and returns what it's played with.
// Returns null if the match isn't active.
export const ensureRunning = async (matchId: string): Promise<MatchSetup | null> => {
	const current = running.get(matchId)
	if (current) return current.setup
	let load = pending.get(matchId)
	if (!load) {
		load = resume(matchId)
		pending.set(matchId, load)
		load.finally(() => pending.delete(matchId)).catch(() => {})
	}
	try {
		return (await load)?.setup ?? null
	} catch (error) {
		console.error(`Couldn't run match ${matchId}`, error)
		return null
	}
}

// A client starts watching a match (opens its stream). Returns a function to call when it stops.
export const watchMatch = (matchId: string) => {
	viewers.set(matchId, (viewers.get(matchId) ?? 0) + 1)
	clearTimeout(stopTimers.get(matchId))
	stopTimers.delete(matchId)
	let watching = true
	return () => {
		if (!watching) return
		watching = false
		const count = (viewers.get(matchId) ?? 1) - 1
		if (count > 0) {
			viewers.set(matchId, count)
		} else {
			viewers.delete(matchId)
			scheduleStopIfUnwatched(matchId)
		}
	}
}

// --- Starting, resuming and stopping --------------------------------------------------------

const begin = async (matchId: string, userId: string): Promise<RunningMatch> => {
	const match = await getMatch({ _id: matchId })
	if (!match) throw new GameError(404, 'Match not found')
	if (match.state !== matchStates.LOBBY) throw new GameError(409, 'The match has already started')
	const players = match.players ?? []
	if (!players.some(player => player.user?._ref === userId)) {
		throw new GameError(403, 'Only players can start the match')
	}
	if (!match.seed || !match.map?._ref) throw new GameError(500, 'The match has no seed or map')

	const setup = await loadMatchSetup(match.map._ref)
	if (!setup.map.terrain) throw new GameError(500, `Map "${setup.map.name}" has no terrain image`)
	const terrain = await loadMapTerrain(setup.map.terrain.url)
	const world = createInitialWorldState({
		terrain,
		teams: players.flatMap(player => (player.user ? [player.user._ref] : [])),
		crabsPerPlayer: setup.config.crabsPerPlayer,
		crabSize: setup.config.crabSize,
		waterLevel: setup.map.initialTideHeight,
		seed: match.seed,
	})

	let started: Match
	try {
		started = await client
			.patch(matchId)
			.ifRevisionId(match._rev) // fails if someone joined or left meanwhile
			.set({
				state: matchStates.ACTIVE,
				phase: matchPhases.SIM,
				round: 1,
				startedAt: new Date().toISOString(),
				currentPhaseEndsAt: phaseEndsAt(setup.config, matchPhases.SIM),
				worldState: toWorldState(world),
				...forAllPlayers(match, 'isReady', false),
			})
			.unset(['queuedEvents', 'offeredCards', 'score', 'finishedAt'])
			.commit<Match>()
	} catch (error) {
		if ((error as { statusCode?: number }).statusCode === 409) {
			throw new GameError(409, 'The match changed while starting. Try again.')
		}
		throw error
	}
	console.log(`Match ${matchId} started with ${players.length} player(s)`)
	const runningMatch = register(matchId, setup)
	enterPhase(runningMatch, started)
	return runningMatch
}

const resume = async (matchId: string): Promise<RunningMatch | null> => {
	const match = await getMatch({ _id: matchId })
	if (!match || match.state !== matchStates.ACTIVE || !match.map?._ref) return null
	const setup = await loadMatchSetup(match.map._ref)
	const phase = match.phase ?? matchPhases.SIM
	const resumed = await client
		.patch(matchId)
		.set({ phase, currentPhaseEndsAt: phaseEndsAt(setup.config, phase) })
		.commit<Match>()
	console.log(`Match ${matchId} resumed: round ${match.round}, ${phase} phase`)
	const runningMatch = register(matchId, setup)
	enterPhase(runningMatch, resumed)
	scheduleStopIfUnwatched(matchId)
	return runningMatch
}

const register = (matchId: string, setup: MatchSetup): RunningMatch => {
	const runningMatch: RunningMatch = { matchId, setup, queue: Promise.resolve(), stopped: false }
	running.set(matchId, runningMatch)
	return runningMatch
}

const stop = (runningMatch: RunningMatch) => {
	runningMatch.stopped = true
	clearTimeout(runningMatch.phaseTimer)
	if (running.get(runningMatch.matchId) === runningMatch) running.delete(runningMatch.matchId)
}

const scheduleStopIfUnwatched = (matchId: string) => {
	if (viewers.get(matchId) || stopTimers.has(matchId)) return
	const timer = setTimeout(() => {
		stopTimers.delete(matchId)
		const runningMatch = running.get(matchId)
		if (runningMatch && !viewers.get(matchId)) {
			console.log(`Match ${matchId} paused: nobody is watching`)
			stop(runningMatch)
		}
	}, STOP_WHEN_UNWATCHED_MS)
	stopTimers.set(matchId, timer)
}

// --- The phase loop -------------------------------------------------------------------------

// Begins the phase the match document is in: a sim phase runs its sim right away (the result is
// written when the phase ends), and every phase ends at currentPhaseEndsAt
const enterPhase = (runningMatch: RunningMatch, match: Match) => {
	if (match.phase === matchPhases.SIM) {
		runningMatch.simResult = runSimInChunks({
			worldState: toSimWorldState(match.worldState),
			queuedEvents: toSimQueuedEvents(match, runningMatch.setup.cards),
			config: toSimConfig(runningMatch.setup.config),
		})
		runningMatch.simResult.catch(() => {}) // reported when the phase ends
	}
	const delay = Math.max(0, Date.parse(match.currentPhaseEndsAt ?? '') - Date.now() || 0)
	runningMatch.phaseTimer = setTimeout(() => changePhase(runningMatch), delay)
}

// Ends the current phase and begins the next, one change at a time
const changePhase = (runningMatch: RunningMatch) => {
	runningMatch.queue = runningMatch.queue.then(async () => {
		if (runningMatch.stopped) return
		try {
			const next = await endPhase(runningMatch)
			if (next && !runningMatch.stopped) enterPhase(runningMatch, next)
		} catch (error) {
			// Stop rather than loop on a broken match; the next viewer resumes it
			console.error(`Match ${runningMatch.matchId} stopped after an error`, error)
			stop(runningMatch)
		}
	})
}

// Writes the end of the current phase. Returns the match in its next phase, or null if it ended.
const endPhase = async (runningMatch: RunningMatch): Promise<Match | null> => {
	const match = await getMatch({ _id: runningMatch.matchId })
	if (!match || match.state !== matchStates.ACTIVE) {
		stop(runningMatch)
		return null
	}
	switch (match.phase) {
		case matchPhases.SIM:
			return endSim(runningMatch, match)
		case matchPhases.PICK:
			return startPlay(runningMatch, match)
		default:
			return startSim(runningMatch, match)
	}
}

// Sim → pick, or the end of the match: writes the sim's end snapshot
const endSim = async (runningMatch: RunningMatch, match: Match): Promise<Match | null> => {
	if (!runningMatch.simResult) throw new Error('The sim phase has no sim')
	const result = await runningMatch.simResult
	const { config, cards } = runningMatch.setup
	const worldState = toWorldState(result.worldState)
	const round = match.round ?? 1

	if (result.worldState.crabs.length === 0 || round >= config.maxRounds) {
		await client
			.patch(match._id)
			.set({
				state: matchStates.FINISHED,
				finishedAt: new Date().toISOString(),
				worldState,
				score: computeScore(result.worldState.safeCrabs, match.players ?? [], config),
			})
			.unset(['phase', 'currentPhaseEndsAt', 'offeredCards', 'queuedEvents'])
			.commit<Match>()
		console.log(`Match ${match._id} finished after round ${round}`)
		stop(runningMatch)
		return null
	}

	const offered = shuffle(cards, `${match.seed}:offer:${round}`).slice(0, config.numberOfCardsOnOffer)
	return client
		.patch(match._id)
		.set({
			phase: matchPhases.PICK,
			currentPhaseEndsAt: phaseEndsAt(config, matchPhases.PICK),
			worldState,
			offeredCards: offered.map(card => ({ _key: card._id, _type: 'reference', _ref: card._id })),
			...forAllPlayers(match, 'isReady', false),
		})
		.unset(['queuedEvents']) // the sim that used them is over
		.commit<Match>()
}

// Pick → play
const startPlay = (runningMatch: RunningMatch, match: Match) =>
	client
		.patch(match._id)
		.set({
			phase: matchPhases.PLAY,
			currentPhaseEndsAt: phaseEndsAt(runningMatch.setup.config, matchPhases.PLAY),
			...forAllPlayers(match, 'isReady', false),
		})
		.commit<Match>()

// Play → the next round's sim. Queued events stay: clients replay the sim with them.
// Picked cards that weren't played are lost.
const startSim = (runningMatch: RunningMatch, match: Match) =>
	client
		.patch(match._id)
		.set({
			phase: matchPhases.SIM,
			round: (match.round ?? 0) + 1,
			currentPhaseEndsAt: phaseEndsAt(runningMatch.setup.config, matchPhases.SIM),
			...forAllPlayers(match, 'isReady', false),
		})
		.unset(['offeredCards', ...playerPaths(match, 'pickedCards')])
		.commit<Match>()

// --- Helpers --------------------------------------------------------------------------------

const phaseSeconds = (config: MatchConfig, phase: Phase) =>
	phase === matchPhases.SIM
		? config.simPhaseDuration
		: phase === matchPhases.PICK
			? config.pickPhaseDuration
			: config.playPhaseDuration

const phaseEndsAt = (config: MatchConfig, phase: Phase) =>
	new Date(Date.now() + phaseSeconds(config, phase) * 1000).toISOString()

// Patch paths for a field on every player (a player's _key is its user _id)
const playerPaths = (match: Match, field: string) =>
	(match.players ?? []).map(player => `players[_key == "${player._key}"].${field}`)

const forAllPlayers = (match: Match, field: string, value: unknown) =>
	Object.fromEntries(playerPaths(match, field).map(path => [path, value]))

// Runs a sim to the end, yielding to the event loop every second of sim time so requests and
// streams aren't held up while it computes
const runSimInChunks = async (input: SimInput): Promise<SimResult> => {
	const sim = await createSim(input)
	try {
		while (!sim.done) {
			for (let i = 0; i < 60 && !sim.done; i++) sim.step()
			await new Promise(resolve => setImmediate(resolve))
		}
		return sim.result()
	} finally {
		sim.free()
	}
}
