// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Builds a fresh Rapier world from a snapshot. Server and clients both build a new world at the
// start of every sim (never carry one over), so they start from identical physics state.
import RAPIER from '@dimforge/rapier2d-deterministic-compat'
import type { Collider, KinematicCharacterController, World } from '@dimforge/rapier2d-deterministic-compat'
import type { SimConfig, SimCrab } from './types.ts'
import type { CellChange, Terrain } from './terrain.ts'
import { CRAB_CONTACT_OFFSET } from './settings.ts'

// Rapier ships as WebAssembly that must be loaded once before use
let ready: Promise<void> | undefined
export const initPhysics = () => (ready ??= RAPIER.init())

export type CrabBody = {
	crab: SimCrab
	// A bare collider, moved with setTranslation. (As a kinematic rigid body it would have a
	// velocity, and Rapier's character controller would carry touching crabs along with it.)
	collider: Collider
	vy: number // vertical speed, px/s (not stored in snapshots: every sim starts at rest)
	grounded: boolean // standing on something at the start of the last step
	landed: boolean // its fall was blocked in the last step (e.g. resting on a corner)
	climbing: boolean // climbed in the last step (so it keeps going, though it's off the ground)
	lastDx: number // horizontal move in the last step, px
	speedMultiplier: number // changed by effects with duration "phase"
}

export type PhysicsWorld = {
	world: World
	terrainCollider: Collider
	controller: KinematicCharacterController
	crabs: CrabBody[] // in snapshot order, which is also update order
	crabByCollider: (collider: Collider) => CrabBody | undefined
	addCrab: (crab: SimCrab) => CrabBody
	removeCrab: (crabBody: CrabBody) => void
	applyTerrainChanges: (changes: CellChange[]) => void
	free: () => void
}

// initPhysics() must have resolved first
export const createPhysicsWorld = (terrain: Terrain, crabs: SimCrab[], config: SimConfig): PhysicsWorld => {
	// Gravity is applied by the crab movement code, so the world itself has none
	const world = new RAPIER.World({ x: 0, y: 0 })
	// Rapier's tolerances are tuned for objects about 1 unit across; we work in px
	world.lengthUnit = config.crabSize

	// Terrain: one voxel collider. Cell (col, row) covers [col, col + 1] × [row, row + 1] cells.
	const solidCells: number[] = []
	for (let row = 0; row < terrain.rows; row++) {
		for (let col = 0; col < terrain.cols; col++) {
			if (terrain.cells[row * terrain.cols + col] === 1) solidCells.push(col, row)
		}
	}
	const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
	const terrainCollider = world.createCollider(
		RAPIER.ColliderDesc.voxels(new Int32Array(solidCells), { x: terrain.cellSize, y: terrain.cellSize }),
		ground
	)

	// Used only to move crabs without passing through things. Climbing is done by crab.ts.
	const controller = world.createCharacterController(CRAB_CONTACT_OFFSET)
	controller.setUp({ x: 0, y: -1 }) // y points down in our world
	controller.enableSnapToGround(terrain.cellSize)
	controller.setSlideEnabled(true)

	const crabBodies: CrabBody[] = []
	const byHandle = new Map<number, CrabBody>()
	const half = config.crabSize / 2
	const addCrab = (crab: SimCrab) => {
		// A square: climbing needs a flat top to stand on
		const collider = world.createCollider(RAPIER.ColliderDesc.cuboid(half, half).setTranslation(crab.x, crab.y))
		const crabBody: CrabBody = {
			crab,
			collider,
			vy: 0,
			grounded: false,
			landed: false,
			climbing: false,
			lastDx: 0,
			speedMultiplier: 1,
		}
		crabBodies.push(crabBody)
		byHandle.set(collider.handle, crabBody)
		return crabBody
	}
	const removeCrab = (crabBody: CrabBody) => {
		byHandle.delete(crabBody.collider.handle)
		world.removeCollider(crabBody.collider, false)
		crabBodies.splice(crabBodies.indexOf(crabBody), 1)
	}
	for (const crab of crabs) addCrab(crab)

	const applyTerrainChanges = (changes: CellChange[]) => {
		for (const { col, row, solid } of changes) terrainCollider.setVoxel(col, row, solid)
	}

	// Scene queries (ray casts, the controller) only see colliders after a step
	world.step()

	return {
		world,
		terrainCollider,
		controller,
		crabs: crabBodies,
		crabByCollider: collider => byHandle.get(collider.handle),
		addCrab,
		removeCrab,
		applyTerrainChanges,
		free: () => world.free(),
	}
}
