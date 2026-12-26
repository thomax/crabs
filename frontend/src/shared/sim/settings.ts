// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Engine settings that aren't part of gameConfig. Server and clients both read them from here,
// so changing a value here changes it everywhere. (Gameplay values live in the gameConfig document.)

// Sim steps per second. Each step advances the world by 1/SIM_STEPS_PER_SECOND s.
export const SIM_STEPS_PER_SECOND = 60

// Terrain resolution: each terrain cell is TERRAIN_CELL_SIZE × TERRAIN_CELL_SIZE px.
// Smaller = smoother holes and bridges, but more cells for physics and a bigger worldState.terrain.
// Safe to change: every encoded terrain records the cell size it was made with.
export const TERRAIN_CELL_SIZE = 4

// A map pixel counts as terrain when its alpha is at least this (0–255).
// A cell is terrain when at least half of its pixels are.
export const TERRAIN_ALPHA_THRESHOLD = 128

// How far ahead (px, beyond its own edge) a crab looks for water before taking a step
export const CRAB_WATER_LOOKAHEAD = 2

// Gap the character controller keeps between a crab and what it touches (px)
export const CRAB_CONTACT_OFFSET = 0.5

// Spawning: crabs are placed in columns this many crabs wide, stacked upward, at the island's left end
export const SPAWN_COLUMNS = 10
