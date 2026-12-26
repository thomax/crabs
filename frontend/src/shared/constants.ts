// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
import type { Match } from './sanity.types.ts'

// Team colors, in the order new players get them (the first one not taken).
// Also caps the number of players in a match.
export const teamColors = ['#e63946', '#1d7fe5', '#f4c430', '#2bb04a', '#9b5de5', '#ff8c1a', '#00b4c6', '#ff5fa2'] as const

export const matchStates = {
	LOBBY: 'lobby',
	ACTIVE: 'active',
	FINISHED: 'finished',
} as const satisfies Record<string, Match['state']>

export const matchPhases = {
	SIM: 'sim',
	PICK: 'pick',
	PLAY: 'play',
} as const satisfies Record<string, NonNullable<Match['phase']>>
