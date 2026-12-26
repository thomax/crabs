// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// One step of crab movement: walk toward the ship, fall, climb, and never walk into water.
import RAPIER from '@dimforge/rapier2d-deterministic-compat'
import type { Collider } from '@dimforge/rapier2d-deterministic-compat'
import type { CrabBody, PhysicsWorld } from './world.ts'
import type { SimConfig } from './types.ts'
import { CRAB_CONTACT_OFFSET, CRAB_WATER_LOOKAHEAD } from './settings.ts'

type Point = { x: number; y: number }

export type ShipRect = { left: number; right: number; top: number; bottom: number }

// Where the ship is: at the right edge of the world, sitting on the water
export const shipRect = (worldWidth: number, waterSurfaceY: number, config: SimConfig): ShipRect => ({
	left: worldWidth - config.shipWidth,
	right: worldWidth,
	top: waterSurfaceY - config.shipHeight,
	bottom: waterSurfaceY,
})

// Whether a crab (a square with half side `half`) overlaps the ship
export const crabTouchesRect = (x: number, y: number, half: number, rect: ShipRect) =>
	x + half >= rect.left && x - half <= rect.right && y + half >= rect.top && y - half <= rect.bottom

// Computes where the crab wants to be after this step. The caller moves all crabs together
// afterwards, so every crab decides from the same positions.
export const moveCrab = (
	physics: PhysicsWorld,
	crabBody: CrabBody,
	config: SimConfig,
	ship: ShipRect,
	waterSurfaceY: number,
	dt: number
): Point => {
	const { collider } = crabBody
	const position = collider.translation()
	const half = config.crabSize / 2

	// The direction that shortens the straight line to the finish point (the ship's centre)
	const shipCentreX = (ship.left + ship.right) / 2
	const direction = shipCentreX >= position.x ? 1 : -1

	// Standing on something (terrain or another crab)? Then it walks, otherwise it falls.
	// A crab whose fall was just blocked counts too: resting edge-on on a corner, the downward
	// check can miss what holds it up.
	crabBody.grounded = crabBody.landed || isGrounded(physics, collider, position)
	if (crabBody.grounded) crabBody.vy = 0

	let dx = 0
	if (crabBody.grounded || crabBody.climbing) {
		// Walk only with something under the next step: terrain, another crab or the ship
		const probeX = position.x + direction * (half + CRAB_WATER_LOOKAHEAD)
		const aboveShip = probeX >= ship.left && probeX <= ship.right
		if (aboveShip || hasGroundBelow(physics, collider, probeX, position.y, waterSurfaceY)) {
			dx = direction * config.crabSpeed * crabBody.speedMultiplier * dt
		}
	}

	// Blocked by terrain or another crab? Climb straight up it, however high, at walking speed.
	if (dx !== 0) {
		const climb = climbHeight(physics, crabBody, position, direction, Math.abs(dx), config)
		if (climb > 0) {
			const rise = Math.min(climb, Math.abs(dx))
			physics.controller.computeColliderMovement(collider, { x: 0, y: -rise })
			const movement = physics.controller.computedMovement()
			crabBody.lastDx = 0
			crabBody.landed = false
			// If something above blocks it (an overhang or a crab), it clings to the face and waits
			crabBody.climbing = true
			return { x: position.x, y: position.y + movement.y }
		}
	}
	crabBody.climbing = false

	// Gravity only pulls crabs that aren't standing on something: pressing a grounded crab into the
	// ground makes it snag on the edges between terrain cells. Snap-to-ground keeps it on slopes.
	if (!crabBody.grounded) crabBody.vy += config.gravity * dt
	const dy = crabBody.vy * dt
	physics.controller.computeColliderMovement(collider, { x: dx, y: dy })
	const movement = physics.controller.computedMovement()
	// Blocked on the way down means it landed
	crabBody.landed = dy > 0 && movement.y < dy - 1e-6
	if (crabBody.landed) crabBody.vy = 0
	crabBody.lastDx = movement.x
	return { x: position.x + movement.x, y: position.y + movement.y }
}

// Whether the crab's own shape, moved down by a hair more than the contact gap, touches something
const isGrounded = (physics: PhysicsWorld, self: Collider, position: Point) =>
	physics.world.castShape(position, 0, { x: 0, y: 1 }, self.shape, 0, CRAB_CONTACT_OFFSET + 1, true, undefined, undefined, self) !== null

// Whether a ray cast straight down from (x, y) hits something before reaching the water
const hasGroundBelow = (physics: PhysicsWorld, self: Collider, x: number, y: number, waterSurfaceY: number) => {
	const distance = waterSurfaceY - y
	if (distance <= 0) return false
	return physics.world.castRay(new RAPIER.Ray({ x, y }, { x: 0, y: 1 }), distance, true, undefined, undefined, self) !== null
}

// How far the crab must rise to get over what blocks its next step: 0 if nothing blocks it, or if it's
// a crab walking the same way (it will move on). Infinity if the obstacle reaches above the crab: it
// keeps climbing and looks for the top again next step.
const climbHeight = (
	physics: PhysicsWorld,
	crabBody: CrabBody,
	position: Point,
	direction: number,
	distance: number,
	config: SimConfig
) => {
	const { collider } = crabBody
	const half = config.crabSize / 2
	const blocker = physics.world.castShape(
		position,
		0,
		{ x: direction, y: 0 },
		collider.shape,
		0,
		distance + CRAB_CONTACT_OFFSET,
		true,
		undefined,
		undefined,
		collider
	)
	if (!blocker) return 0
	const blockingCrab = physics.crabByCollider(blocker.collider)
	if (blockingCrab && blockingCrab.lastDx * direction > 0) return 0

	// Find the top of the obstacle just in front of the crab, looking down from the crab's own top.
	// Nothing there means it's blocked higher up (an overhang): it can't climb that, so it waits.
	const crabTop = position.y - half
	const bottom = position.y + half
	const probeX = position.x + direction * (half + CRAB_CONTACT_OFFSET + 1)
	const ray = new RAPIER.Ray({ x: probeX, y: crabTop }, { x: 0, y: 1 })
	const hit = physics.world.castRay(ray, config.crabSize, true, undefined, undefined, collider)
	if (!hit) return 0
	if (hit.timeOfImpact === 0) return Infinity // the face goes on above the crab
	const top = crabTop + hit.timeOfImpact
	// The ground it's standing on is no obstacle (but a climbing crab keeps going until it clears the top)
	if (!crabBody.climbing && bottom - top <= CRAB_CONTACT_OFFSET) return 0
	// Rise until the bottom clears the top by more than the contact gap, so the crab can step over
	const rise = bottom - (top - 2 * CRAB_CONTACT_OFFSET)
	return rise > 1e-3 ? rise : 0
}
