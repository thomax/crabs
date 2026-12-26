// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
import type { Match } from './sanity.types.ts'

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
