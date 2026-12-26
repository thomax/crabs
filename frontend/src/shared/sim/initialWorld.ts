// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// The world at match start: every team's crabs at the left end of the island.
import { shuffle } from './random.ts'
import type { SimCrab, SimWorldState } from './types.ts'
import { encodeTerrain, surfaceYAt, terrainHeight, terrainWidth } from './terrain.ts'
import type { Terrain } from './terrain.ts'
import { CRAB_CONTACT_OFFSET, SPAWN_COLUMNS } from './settings.ts'

export type InitialWorldInput = {
	terrain: Terrain
	teams: string[] // user _ids, in player order
	crabsPerPlayer: number
	crabSize: number
	waterLevel: number // the map's initialTideHeight
	seed: string // the match seed
}

// x (px) of the left edge of the first terrain column that rises above the water
const islandLeftEdge = (terrain: Terrain, waterSurfaceY: number, crabSize: number) => {
	for (let x = terrain.cellSize / 2; x < terrainWidth(terrain); x += terrain.cellSize) {
		const surface = surfaceYAt(terrain, x)
		if (surface !== null && surface < waterSurfaceY - crabSize) return x - terrain.cellSize / 2
	}
	throw new Error('The map has no terrain above the water')
}

export const createInitialWorldState = (input: InitialWorldInput): SimWorldState => {
	const { terrain, teams, crabsPerPlayer, crabSize, waterLevel, seed } = input
	const waterSurfaceY = terrainHeight(terrain) - waterLevel
	const radius = crabSize / 2
	const left = islandLeftEdge(terrain, waterSurfaceY, crabSize)

	// Mix the teams, so no team always starts in front
	const owners = shuffle(
		teams.flatMap(team => Array.from({ length: crabsPerPlayer }, () => team)),
		`${seed}:spawn`
	)

	// Columns of crabs stacked upward, so no two overlap; they settle in the first sim steps
	const crabs: SimCrab[] = owners.map((team, i) => {
		const column = i % SPAWN_COLUMNS
		const level = Math.floor(i / SPAWN_COLUMNS)
		const x = left + radius + column * crabSize
		const ground = surfaceYAt(terrain, x) ?? waterSurfaceY
		const y = ground - radius - CRAB_CONTACT_OFFSET - level * crabSize
		return { id: `c${i}`, team, x, y }
	})

	return { terrain: encodeTerrain(terrain), waterLevel, crabs, safeCrabs: [] }
}
