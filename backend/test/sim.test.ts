import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
	createInitialWorldState,
	createSim,
	createTerrain,
	decodeTerrain,
	encodeTerrain,
	randomNumber,
	runSim,
	setRect,
	shuffle,
	terrainHeight,
} from '../src/shared/sim/index.ts'
import type { SimConfig, SimCrab, SimWorldState } from '../src/shared/sim/index.ts'
import { terrainFromPng } from '../src/mapTerrain.ts'

const config: SimConfig = {
	crabSpeed: 30,
	crabSize: 20,
	gravity: 800,
	tideRise: 18,
	simPhaseDuration: 10,
	shipWidth: 60,
	shipHeight: 40,
}

// A 400×200 px world: flat ground with its top at y = 160, from x = 0 to islandEnd
const flatIsland = (islandEnd: number) => {
	const terrain = createTerrain(400, 200)
	setRect(terrain, 0, 160, islandEnd, 40, true)
	return terrain
}

const world = (islandEnd: number, crabs: SimCrab[], waterLevel = 10): SimWorldState => ({
	terrain: encodeTerrain(flatIsland(islandEnd)),
	waterLevel,
	crabs,
	safeCrabs: [],
})

// A crab resting on the flat ground
const crab = (id: string, x: number, team = 'team-a'): SimCrab => ({ id, team, x, y: 149.5 })

test('random: the same seed gives the same result, other seeds differ', () => {
	assert.equal(randomNumber(10, 'abc:offer:1'), randomNumber(10, 'abc:offer:1'))
	assert.notEqual(randomNumber(10, 'abc:offer:1'), randomNumber(10, 'abc:offer:2'))
	const draws = Array.from({ length: 100 }, (_, i) => randomNumber(10, `abc:${i}`))
	assert.ok(draws.every(n => n >= 0 && n < 10))
	// Pinned values: if these change, seedrandom's numbers changed and running matches would desync
	assert.equal(randomNumber(1, 'hello'), 0.5463663768140734)
	const items = [1, 2, 3, 4, 5, 6, 7, 8]
	assert.deepEqual(shuffle(items, 'abc'), shuffle(items, 'abc'))
	assert.notDeepEqual(shuffle(items, 'abc'), items)
	assert.deepEqual(shuffle(items, 'abc').sort(), items)
})

test('terrain: encode/decode round-trips', () => {
	const terrain = flatIsland(280)
	setRect(terrain, 50, 20, 30, 30, true)
	setRect(terrain, 100, 170, 8, 8, false)
	const decoded = decodeTerrain(encodeTerrain(terrain))
	assert.equal(decoded.cols, terrain.cols)
	assert.equal(decoded.rows, terrain.rows)
	assert.deepEqual(decoded.cells, terrain.cells)
	// Starting with a solid cell, and an all-solid grid, also round-trip
	const full = createTerrain(40, 40)
	full.cells.fill(1)
	assert.deepEqual(decodeTerrain(encodeTerrain(full)).cells, full.cells)
})

test('terrain from PNG: a cell is solid when at least half its pixels are opaque', () => {
	const width = 8
	const height = 4
	const data = new Uint8Array(width * height * 4)
	// Left 4×4 cell fully opaque, right cell only one opaque column (a quarter)
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < 4; x++) data[(y * width + x) * 4 + 3] = 255
		data[(y * width + 4) * 4 + 3] = 255
	}
	const terrain = terrainFromPng({ width, height, data })
	assert.deepEqual([...terrain.cells], [1, 0])
})

test('a crab walks toward the ship at crab speed', async () => {
	const sim = await createSim({ worldState: world(400, [crab('c0', 50)]), queuedEvents: [], config })
	for (let i = 0; i < 60; i++) sim.step() // 1 s
	const [moved] = sim.crabs()
	sim.free()
	assert.ok(moved, 'crab still in the world')
	assert.ok(Math.abs(moved.x - 80) < 3, `expected x ≈ 80 after 1 s, got ${moved.x}`)
	assert.ok(Math.abs(moved.y - 149.5) < 1, `expected the crab on the ground, got y = ${moved.y}`)
})

test('a crab stops at the water and does not drown', async () => {
	const { worldState, log } = await runSim({ worldState: world(280, [crab('c0', 200)]), queuedEvents: [], config })
	const [stopped] = worldState.crabs
	assert.ok(stopped, `crab should survive, log: ${JSON.stringify(log)}`)
	assert.ok(stopped.x < 280 && stopped.x > 255, `expected the crab waiting at the edge, got x = ${stopped.x}`)
})

test('a crab that reaches the ship is safe', async () => {
	const { worldState, log } = await runSim({ worldState: world(400, [crab('c0', 250)]), queuedEvents: [], config })
	assert.equal(worldState.crabs.length, 0)
	assert.deepEqual(
		worldState.safeCrabs.map(c => c.id),
		['c0']
	)
	assert.ok(log.some(entry => entry.type === 'safe' && entry.crabId === 'c0'))
})

test('the tide rises at the end of the sim and drowns crabs below it', async () => {
	// Water surface at y = 175; the crab waits at the edge, standing at y = 160.
	// After the rise (18 px) the surface is at 157, above the crab's feet.
	const { worldState, log } = await runSim({
		worldState: world(280, [crab('c0', 240)], 25),
		queuedEvents: [],
		config,
	})
	assert.equal(worldState.waterLevel, 43)
	assert.equal(worldState.crabs.length, 0)
	assert.ok(log.some(entry => entry.type === 'drowned' && entry.crabId === 'c0'))
})

test('crabs climb over each other instead of passing through', async () => {
	// A crab waiting at the water's edge, and one behind it
	const { worldState } = await runSim({
		worldState: world(280, [crab('front', 262), crab('back', 200)]),
		queuedEvents: [],
		config,
	})
	const front = worldState.crabs.find(c => c.id === 'front')
	const back = worldState.crabs.find(c => c.id === 'back')
	assert.ok(front && back, 'both crabs survive')
	const dx = front.x - back.x
	const dy = front.y - back.y
	assert.ok(dx * dx + dy * dy >= 19 * 19, `crabs overlap: ${JSON.stringify({ front, back })}`)
	assert.ok(back.y < front.y - 5, `expected the back crab on top of the front one: ${JSON.stringify({ front, back })}`)
})

// A flat island (ground top at y = 160) with a 20 px wide wall at x = 150..170 whose top is at wallTop
const islandWithWall = (wallTop: number) => {
	const terrain = flatIsland(280)
	setRect(terrain, 150, wallTop, 20, 160 - wallTop, true)
	return terrain
}

test('a crab climbs a wall of any height at walking speed, then carries on', async () => {
	// The wall is 60 px high, three crabs tall
	const worldState = { ...world(280, [crab('c0', 100)]), terrain: encodeTerrain(islandWithWall(100)) }
	const sim = await createSim({ worldState, queuedEvents: [], config })
	let reachedTopAt = -1
	while (!sim.done) {
		sim.step()
		const [c] = sim.crabs()
		if (reachedTopAt < 0 && c && c.y + 10 <= 100) reachedTopAt = sim.timeMs / 1000
	}
	const [end] = sim.crabs()
	sim.free()
	// 40 px of walking to the wall, then 60 px of climbing, both at 30 px/s
	assert.ok(Math.abs(reachedTopAt - 100 / 30) < 0.25, `expected the top after ≈ 3.3 s, got ${reachedTopAt} s`)
	assert.ok(end && end.x > 170, `expected the crab past the wall, got ${JSON.stringify(end)}`)
})

test('a crab climbing a wall waits under an overhang', async () => {
	// A wall up to y = 60, with a ledge sticking out 30 px over the crab's side at y = 60..70
	const terrain = islandWithWall(60)
	setRect(terrain, 120, 60, 30, 10, true)
	const worldState = { ...world(280, [crab('c0', 100)]), terrain: encodeTerrain(terrain) }
	const { worldState: end } = await runSim({ worldState, queuedEvents: [], config })
	const [c] = end.crabs
	assert.ok(c && c.x < 150, `expected the crab still on the near side, got ${JSON.stringify(c)}`)
	assert.ok(Math.abs(c.y - 80.5) < 2, `expected the crab clinging just under the ledge, got ${JSON.stringify(c)}`)
})

test('the same input gives the same result', async () => {
	const terrain = flatIsland(300)
	setRect(terrain, 120, 140, 40, 20, true) // a step to climb
	const start = createInitialWorldState({
		terrain,
		teams: ['team-a', 'team-b', 'team-c'],
		crabsPerPlayer: 10,
		crabSize: 20,
		waterLevel: 10,
		seed: 'determinism',
	})
	const input = {
		worldState: start,
		queuedEvents: [{ card: rush, team: 'team-a', queuedAt: 2500 }],
		config,
	}
	const first = await runSim(input)
	const second = await runSim(input)
	assert.equal(JSON.stringify(first), JSON.stringify(second))
})

test('initial world: every team gets its crabs, unique ids, standing above the water', () => {
	const terrain = flatIsland(300)
	const state = createInitialWorldState({
		terrain,
		teams: ['team-a', 'team-b'],
		crabsPerPlayer: 10,
		crabSize: 20,
		waterLevel: 10,
		seed: 'spawn-test',
	})
	assert.equal(state.crabs.length, 20)
	assert.equal(new Set(state.crabs.map(c => c.id)).size, 20)
	assert.equal(state.crabs.filter(c => c.team === 'team-a').length, 10)
	const surfaceY = terrainHeight(terrain) - state.waterLevel
	assert.ok(state.crabs.every(c => c.y + 10 < surfaceY && c.x < 300))
})

// A card whose effect has no handler yet: it is logged, and the sim carries on
const rush = {
	name: 'Rush',
	targetType: 'crabs-team' as const,
	duration: 'phase' as const,
	effects: [{ _key: 'e0', _type: 'effect' as const, category: 'speed' as const, value: 2 }],
}

test('a queued card fires at its queuedAt; unsupported effects are logged', async () => {
	const { log } = await runSim({
		worldState: world(400, [crab('c0', 50)]),
		queuedEvents: [{ card: rush, team: 'team-a', queuedAt: 1000 }],
		config,
	})
	const fired = log.find(entry => entry.type === 'event')
	assert.equal(fired?.step, 60)
	assert.ok(log.some(entry => entry.type === 'unsupported-effect' && entry.detail === 'Rush: speed'))
})
