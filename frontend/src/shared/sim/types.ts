// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Plain data types for the sim. They mirror the Sanity schema (worldState, eventCard) without
// Sanity's _type/_key bookkeeping; the backend converts at the boundary.
// Coordinates are px, origin top-left, y pointing down (as in the map image).
import type { EventCard } from '../sanity.types.ts'

// The gameConfig values the sim uses
export type SimConfig = {
	crabSpeed: number // px/s
	crabSize: number // px (a crab is a circle this wide)
	gravity: number // px/s²
	tideRise: number // px per sim phase
	simPhaseDuration: number // s
	shipWidth: number // px (from the ship sprite)
	shipHeight: number // px
}

export type SimCrab = {
	id: string
	team: string // the owning player's user _id
	x: number // centre
	y: number // centre
}

// Matches the worldState schema type
export type SimWorldState = {
	terrain: string // encoded with encodeTerrain()
	waterLevel: number // tide height in px above the bottom edge of the world
	crabs: SimCrab[] // alive
	safeCrabs: SimCrab[] // reached the ship, in finish order
}

// What the sim needs from an eventCard
export type SimCard = Pick<EventCard, 'name' | 'targetType' | 'duration' | 'effects'> & {
	areaDimensions?: EventCard['areaDimensions'] | null // queries give null for a card without one
}

// A played card, queued for the next sim phase
export type QueuedEvent = {
	card: SimCard
	team: string // user _id of the player who played it
	target?: { x: number; y: number } // not used by crabs-team cards
	queuedAt: number // ms into the sim phase
}

// Things that happened during a sim, in order
export type SimLogEntry = {
	step: number
	type: 'drowned' | 'safe' | 'out-of-bounds' | 'event' | 'unsupported-effect'
	crabId?: string
	detail?: string
}
