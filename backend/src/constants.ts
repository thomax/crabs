import type { Match } from './sanity.types.ts'

export const matchStates = {
	LOBBY: 'lobby',
	ACTIVE: 'active',
	FINISHED: 'finished',
} as const satisfies Record<string, Match['state']>

export const activeStates = {
	SIM: 'sim',
	PICK: 'pick',
	PLAY: 'play',
} as const satisfies Record<string, NonNullable<Match['activeState']>>
