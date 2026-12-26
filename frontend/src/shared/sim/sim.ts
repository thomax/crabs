// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// One sim phase: from a start snapshot and the queued event cards to an end snapshot.
// createSim() can be stepped frame by frame (client playback); runSim() runs it to the end (server).
// Both give identical results for identical input.
import type { QueuedEvent, SimConfig, SimCrab, SimLogEntry, SimWorldState } from './types.ts'
import { decodeTerrain, encodeTerrain, setRectAround, terrainHeight, terrainWidth } from './terrain.ts'
import { createPhysicsWorld, initPhysics } from './world.ts'
import type { CrabBody } from './world.ts'
import { crabTouchesRect, moveCrab, shipRect } from './crab.ts'
import { effectHandlers } from './effects.ts'
import type { EffectContext } from './effects.ts'
import { SIM_STEPS_PER_SECOND } from './settings.ts'

export type SimInput = {
	worldState: SimWorldState
	queuedEvents: QueuedEvent[]
	config: SimConfig
}

export type SimResult = {
	worldState: SimWorldState
	log: SimLogEntry[]
}

export type Sim = {
	totalSteps: number
	readonly stepIndex: number // steps taken so far
	readonly done: boolean
	readonly timeMs: number
	readonly terrainVersion: number // goes up whenever terrain changes, so renderers know to redraw
	// Current state, for rendering
	crabs: () => SimCrab[]
	waterLevel: () => number
	terrain: () => string
	// Advances one step; at the last step the tide rises. Does nothing once done.
	step: () => void
	// End snapshot and log. Only valid once done.
	result: () => SimResult
	// Releases the physics world
	free: () => void
}

// The step at which an event queued for `ms` into the phase fires
export const stepForMs = (ms: number) => Math.ceil((ms * SIM_STEPS_PER_SECOND) / 1000)

export const createSim = async (input: SimInput): Promise<Sim> => {
	await initPhysics()
	const { config } = input
	const terrain = decodeTerrain(input.worldState.terrain)
	const width = terrainWidth(terrain)
	const height = terrainHeight(terrain)
	const half = config.crabSize / 2
	const dt = 1 / SIM_STEPS_PER_SECOND
	const totalSteps = Math.round(config.simPhaseDuration * SIM_STEPS_PER_SECOND)

	let waterLevel = input.worldState.waterLevel
	const waterSurfaceY = () => height - waterLevel
	const physics = createPhysicsWorld(
		terrain,
		input.worldState.crabs.map(crab => ({ ...crab })),
		config
	)
	const safeCrabs = input.worldState.safeCrabs.map(crab => ({ ...crab }))
	const log: SimLogEntry[] = []

	// Events in firing order: by queuedAt, then input order (the backend queues them in player order)
	const events = input.queuedEvents
		.map((event, index) => ({ event, index, step: Math.min(stepForMs(event.queuedAt), totalSteps - 1) }))
		.sort((a, b) => a.step - b.step || a.index - b.index)
	let nextEvent = 0

	let stepIndex = 0
	let done = false
	let terrainVersion = 0

	const setTerrainRect = (cx: number, cy: number, w: number, h: number, solid: boolean) => {
		const changes = setRectAround(terrain, cx, cy, w, h, solid)
		if (changes.length > 0) {
			physics.applyTerrainChanges(changes)
			terrainVersion++
		}
	}

	const fireEvent = (event: QueuedEvent) => {
		log.push({ step: stepIndex, type: 'event', detail: `${event.card.name} by ${event.team}` })
		const area = event.card.areaDimensions
		for (const effect of event.card.effects) {
			const handler = effect.category ? effectHandlers[effect.category] : undefined
			if (!handler) {
				log.push({ step: stepIndex, type: 'unsupported-effect', detail: `${event.card.name}: ${effect.category}` })
				continue
			}
			const context: EffectContext = {
				event,
				effect,
				step: stepIndex,
				config,
				physics,
				terrain,
				crabsInArea: () => {
					if (!event.target || !area?.x || !area?.y) return []
					const { x: cx, y: cy } = event.target
					const halfW = area.x / 2
					const halfH = area.y / 2
					return physics.crabs.filter(({ collider }) => {
						const p = collider.translation()
						return p.x >= cx - halfW && p.x <= cx + halfW && p.y >= cy - halfH && p.y <= cy + halfH
					})
				},
				ownCrabs: () => physics.crabs.filter(({ crab }) => crab.team === event.team),
				setTerrainRect,
				log: entry => log.push({ ...entry, step: stepIndex }),
			}
			handler(context)
		}
	}

	const crabSnapshot = ({ crab, collider }: CrabBody): SimCrab => {
		const p = collider.translation()
		return { ...crab, x: p.x, y: p.y }
	}

	// Removes crabs that touched water, reached the ship or left the world
	const resolveCrabs = () => {
		const ship = shipRect(width, waterSurfaceY(), config)
		for (const crabBody of physics.crabs.slice()) {
			const { x, y } = crabBody.collider.translation()
			let type: SimLogEntry['type'] | undefined
			if (crabTouchesRect(x, y, half, ship)) {
				type = 'safe'
				safeCrabs.push(crabSnapshot(crabBody))
			} else if (y + half >= waterSurfaceY()) {
				type = 'drowned'
			} else if (x < -half || x > width + half) {
				type = 'out-of-bounds'
			}
			if (type) {
				log.push({ step: stepIndex, type, crabId: crabBody.crab.id })
				physics.removeCrab(crabBody)
			}
		}
	}

	const finish = () => {
		// The tide rises (and the ship with it); crabs caught by it drown
		waterLevel += config.tideRise
		for (const crabBody of physics.crabs.slice()) {
			if (crabBody.collider.translation().y + half >= waterSurfaceY()) {
				log.push({ step: stepIndex, type: 'drowned', crabId: crabBody.crab.id })
				physics.removeCrab(crabBody)
			}
		}
		done = true
	}

	const step = () => {
		if (done) return
		while (nextEvent < events.length && events[nextEvent]!.step === stepIndex) {
			fireEvent(events[nextEvent]!.event)
			nextEvent++
		}
		const ship = shipRect(width, waterSurfaceY(), config)
		// Every crab decides from the same positions; then they all move
		const moves = physics.crabs.map(crabBody => moveCrab(physics, crabBody, config, ship, waterSurfaceY(), dt))
		physics.crabs.forEach((crabBody, i) => crabBody.collider.setTranslation(moves[i]!))
		physics.world.step() // updates the scene queries for the next step
		stepIndex++
		resolveCrabs()
		if (stepIndex >= totalSteps) finish()
	}

	return {
		totalSteps,
		get stepIndex() {
			return stepIndex
		},
		get done() {
			return done
		},
		get timeMs() {
			return (stepIndex * 1000) / SIM_STEPS_PER_SECOND
		},
		get terrainVersion() {
			return terrainVersion
		},
		crabs: () => physics.crabs.map(crabSnapshot),
		waterLevel: () => waterLevel,
		terrain: () => encodeTerrain(terrain),
		step,
		result: () => {
			if (!done) throw new Error('Sim is still running')
			return {
				worldState: {
					terrain: encodeTerrain(terrain),
					waterLevel,
					crabs: physics.crabs.map(crabSnapshot),
					safeCrabs,
				},
				log,
			}
		},
		free: () => physics.free(),
	}
}

// Runs a whole sim phase at once (the server's authoritative run)
export const runSim = async (input: SimInput): Promise<SimResult> => {
	const sim = await createSim(input)
	try {
		while (!sim.done) sim.step()
		return sim.result()
	} finally {
		sim.free()
	}
}
