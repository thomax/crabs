// Turns a map's terrain PNG into sim terrain. Backend only: clients get the terrain from worldState.
import { PNG } from 'pngjs'
import { createTerrain, TERRAIN_ALPHA_THRESHOLD } from './shared/sim/index.ts'
import type { Terrain } from './shared/sim/index.ts'

// A cell is solid when at least half of its pixels are opaque enough
export const terrainFromPng = (png: { width: number; height: number; data: Uint8Array }): Terrain => {
	const terrain = createTerrain(png.width, png.height)
	const { cellSize, cols, rows } = terrain
	for (let row = 0; row < rows; row++) {
		for (let col = 0; col < cols; col++) {
			let opaque = 0
			let total = 0
			for (let y = row * cellSize; y < Math.min((row + 1) * cellSize, png.height); y++) {
				for (let x = col * cellSize; x < Math.min((col + 1) * cellSize, png.width); x++) {
					total++
					if ((png.data[(y * png.width + x) * 4 + 3] ?? 0) >= TERRAIN_ALPHA_THRESHOLD) opaque++
				}
			}
			if (opaque * 2 >= total) terrain.cells[row * cols + col] = 1
		}
	}
	return terrain
}

// Fetches a map's terrain image (e.g. its Sanity CDN URL) and converts it
export const loadMapTerrain = async (url: string): Promise<Terrain> => {
	const response = await fetch(url)
	if (!response.ok) {
		throw new Error(`Couldn't fetch map terrain (${response.status}): ${url}`)
	}
	const png = PNG.sync.read(Buffer.from(await response.arrayBuffer()))
	return terrainFromPng(png)
}
