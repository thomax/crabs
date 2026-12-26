// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// The bridge between a match document and the sim: what a running match is played with
// (MatchSetup), and conversions from Sanity's shapes to the sim's plain data and back.
// Shared, so the server and every client build exactly the same sim input from the same match.
import type { EventCardsQueryResult, GameConfigQueryResult, MapQueryResult, Match, WorldState } from './sanity.types.ts'
import type { QueuedEvent, SimConfig, SimCrab, SimWorldState } from './sim/types.ts'

export type MatchConfig = NonNullable<GameConfigQueryResult>
export type MatchCard = EventCardsQueryResult[number]
export type MatchMap = NonNullable<MapQueryResult>

// What a running match is played with. The server loads it from Sanity when the match starts or
// resumes, and sends the same copy to clients (the `setup` event on the match stream).
export type MatchSetup = {
	config: MatchConfig
	cards: MatchCard[] // every published event card
	map: MatchMap
}

export const toSimConfig = (config: MatchConfig): SimConfig => {
	const ship = config.shipSprite
	if (!ship?.width || !ship.height) {
		throw new Error('The game config needs a ship sprite: its size is the ship hitbox')
	}
	return {
		crabSpeed: config.crabSpeed,
		crabSize: config.crabSize,
		gravity: config.gravity,
		tideRise: config.tideRise,
		simPhaseDuration: config.simPhaseDuration,
		shipWidth: ship.width,
		shipHeight: ship.height,
	}
}

type SanityCrab = NonNullable<WorldState['crabs']>[number]

const toSimCrab = (crab: SanityCrab): SimCrab => ({
	id: crab._key,
	team: crab.owner?._ref ?? '',
	x: crab.x ?? 0,
	y: crab.y ?? 0,
})

const toSanityCrab = (crab: SimCrab): SanityCrab => ({
	_key: crab.id,
	_type: 'crab',
	owner: { _type: 'reference', _ref: crab.team, _weak: true },
	x: crab.x,
	y: crab.y,
})

export const toSimWorldState = (worldState: WorldState | undefined): SimWorldState => ({
	terrain: worldState?.terrain ?? '',
	waterLevel: worldState?.waterLevel ?? 0,
	crabs: (worldState?.crabs ?? []).map(toSimCrab),
	safeCrabs: (worldState?.safeCrabs ?? []).map(toSimCrab),
})

export const toWorldState = (worldState: SimWorldState): WorldState => ({
	_type: 'worldState',
	terrain: worldState.terrain,
	waterLevel: worldState.waterLevel,
	crabs: worldState.crabs.map(toSanityCrab),
	safeCrabs: worldState.safeCrabs.map(toSanityCrab),
})

// The match's queued events as sim input, in player order. The sim fires them by queuedAt, and
// events at the same moment in this order. Events whose card is unknown are skipped.
export const toSimQueuedEvents = (match: Match, cards: MatchCard[]): QueuedEvent[] => {
	const playerOrder = (match.players ?? []).map(player => player.user?._ref)
	const events = (match.queuedEvents ?? []).flatMap((event): QueuedEvent[] => {
		const card = cards.find(c => c._id === event.card?._ref)
		if (!card || !event.owner || event.queuedAt === undefined) return []
		const { target } = event
		return [
			{
				card,
				team: event.owner._ref,
				queuedAt: event.queuedAt,
				...(target?.x !== undefined && target.y !== undefined ? { target: { x: target.x, y: target.y } } : {}),
			},
		]
	})
	// A stable sort: each player's own events keep their order
	return events.sort((a, b) => playerOrder.indexOf(a.team) - playerOrder.indexOf(b.team))
}
