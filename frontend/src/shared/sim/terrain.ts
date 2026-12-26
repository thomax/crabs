// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Terrain as a grid of square cells, each solid or empty. The backend builds it from a map PNG;
// worldState.terrain stores it as a string (see encodeTerrain).
import { TERRAIN_CELL_SIZE } from './settings.ts'

export type Terrain = {
	cellSize: number // px per cell side
	cols: number
	rows: number
	cells: Uint8Array // row-major, 1 = solid
}

export const createTerrain = (width: number, height: number, cellSize = TERRAIN_CELL_SIZE): Terrain => {
	const cols = Math.ceil(width / cellSize)
	const rows = Math.ceil(height / cellSize)
	return { cellSize, cols, rows, cells: new Uint8Array(cols * rows) }
}

// World size in px
export const terrainWidth = (terrain: Terrain) => terrain.cols * terrain.cellSize
export const terrainHeight = (terrain: Terrain) => terrain.rows * terrain.cellSize

export const isSolidCell = (terrain: Terrain, col: number, row: number) =>
	col >= 0 && row >= 0 && col < terrain.cols && row < terrain.rows && terrain.cells[row * terrain.cols + col] === 1

export const isSolidAt = (terrain: Terrain, x: number, y: number) =>
	isSolidCell(terrain, Math.floor(x / terrain.cellSize), Math.floor(y / terrain.cellSize))

// A changed cell, so the physics world can mirror the edit
export type CellChange = { col: number; row: number; solid: boolean }

// Makes every cell overlapping the rectangle solid (or empty). Returns the cells that changed.
export const setRect = (terrain: Terrain, x: number, y: number, width: number, height: number, solid: boolean) => {
	const changes: CellChange[] = []
	const { cellSize, cols, rows } = terrain
	const col0 = Math.max(0, Math.floor(x / cellSize))
	const row0 = Math.max(0, Math.floor(y / cellSize))
	const col1 = Math.min(cols - 1, Math.ceil((x + width) / cellSize) - 1)
	const row1 = Math.min(rows - 1, Math.ceil((y + height) / cellSize) - 1)
	const value = solid ? 1 : 0
	for (let row = row0; row <= row1; row++) {
		for (let col = col0; col <= col1; col++) {
			const index = row * cols + col
			if (terrain.cells[index] !== value) {
				terrain.cells[index] = value
				changes.push({ col, row, solid })
			}
		}
	}
	return changes
}

// Same, for a rectangle given by its centre (how event card areas are targeted)
export const setRectAround = (terrain: Terrain, cx: number, cy: number, width: number, height: number, solid: boolean) =>
	setRect(terrain, cx - width / 2, cy - height / 2, width, height, solid)

// y (px) of the top of the highest solid cell in the column containing x, or null if the column is empty
export const surfaceYAt = (terrain: Terrain, x: number): number | null => {
	const col = Math.floor(x / terrain.cellSize)
	for (let row = 0; row < terrain.rows; row++) {
		if (isSolidCell(terrain, col, row)) return row * terrain.cellSize
	}
	return null
}

// --- Encoding -------------------------------------------------------------------------------
// Format: "t1:<cellSize>:<cols>:<rows>:<base64>". The base64 holds run lengths of alternating
// empty/solid cells (starting with empty, row-major), each as an unsigned LEB128 varint.
// Islands are mostly long runs, so a 640×416 grid encodes to a few kB.

const toBase64 = (bytes: Uint8Array) => {
	let binary = ''
	const chunk = 0x8000
	for (let i = 0; i < bytes.length; i += chunk) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
	}
	return btoa(binary)
}

const fromBase64 = (text: string) => {
	const binary = atob(text)
	const bytes = new Uint8Array(binary.length)
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
	return bytes
}

export const encodeTerrain = (terrain: Terrain): string => {
	const bytes: number[] = []
	const pushVarint = (value: number) => {
		while (value >= 0x80) {
			bytes.push((value & 0x7f) | 0x80)
			value >>>= 7
		}
		bytes.push(value)
	}
	let current = 0
	let run = 0
	for (const cell of terrain.cells) {
		if (cell === current) {
			run++
		} else {
			pushVarint(run)
			current = cell
			run = 1
		}
	}
	pushVarint(run)
	return `t1:${terrain.cellSize}:${terrain.cols}:${terrain.rows}:${toBase64(new Uint8Array(bytes))}`
}

export const decodeTerrain = (encoded: string): Terrain => {
	const [version, cellSize, cols, rows, data] = encoded.split(':')
	if (version !== 't1' || !cellSize || !cols || !rows || data === undefined) {
		throw new Error('Unknown terrain encoding')
	}
	const terrain: Terrain = {
		cellSize: Number(cellSize),
		cols: Number(cols),
		rows: Number(rows),
		cells: new Uint8Array(Number(cols) * Number(rows)),
	}
	const bytes = fromBase64(data)
	let offset = 0
	let index = 0
	let value = 0
	while (offset < bytes.length) {
		let run = 0
		let shift = 0
		let byte
		do {
			byte = bytes[offset++] as number
			run |= (byte & 0x7f) << shift
			shift += 7
		} while (byte & 0x80)
		if (value === 1) terrain.cells.fill(1, index, index + run)
		index += run
		value = 1 - value
	}
	if (index !== terrain.cells.length) {
		throw new Error(`Terrain encoding covers ${index} cells, expected ${terrain.cells.length}`)
	}
	return terrain
}
