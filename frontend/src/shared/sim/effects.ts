// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Event card effects. A card's effects[] each name a category; runSim calls the handler for that
// category when the card's queuedAt comes up. Categories without a handler are logged and skipped.
// The handlers themselves are added with the event card tasks.
import type { EventCard } from '../sanity.types.ts'
import type { CrabBody, PhysicsWorld } from './world.ts'
import type { QueuedEvent, SimConfig, SimLogEntry } from './types.ts'
import type { Terrain } from './terrain.ts'

export type Effect = EventCard['effects'][number]
export type EffectCategory = NonNullable<Effect['category']>

// What a handler can see and change
export type EffectContext = {
	event: QueuedEvent
	effect: Effect
	step: number
	config: SimConfig
	physics: PhysicsWorld
	terrain: Terrain
	// Alive crabs whose centre lies in the card's area (areaDimensions centred on the target)
	crabsInArea: () => CrabBody[]
	// Alive crabs of the team that played the card
	ownCrabs: () => CrabBody[]
	// Makes terrain in a rectangle (given by its centre) solid or empty, in the physics world too
	setTerrainRect: (cx: number, cy: number, width: number, height: number, solid: boolean) => void
	log: (entry: Omit<SimLogEntry, 'step'>) => void
}

export type EffectHandler = (context: EffectContext) => void

export const effectHandlers: Partial<Record<EffectCategory, EffectHandler>> = {}
