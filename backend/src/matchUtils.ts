import type { Match } from './shared/sanity.types.ts'
import { matchStates, matchPhases } from './shared/constants.ts'

// match.state changes from 'lobby' -> 'active' -> 'finished'
export const nextMatchState = (match: Match): Record<string, string | undefined> => {
	const { state, phase } = match
	switch (state) {
		case matchStates.LOBBY:
			return { state: matchStates.ACTIVE, phase: matchPhases.SIM }
		case matchStates.ACTIVE:
			// The game loop cycles through 'sim' -> 'pick' -> 'play'
			switch (phase) {
				case matchPhases.SIM:
					return { state: matchStates.ACTIVE, phase: matchPhases.PICK }
				case matchPhases.PICK:
					return { state: matchStates.ACTIVE, phase: matchPhases.PLAY }
				case matchPhases.PLAY:
					return { state: matchStates.ACTIVE, phase: matchPhases.SIM }
					break
			}
		case matchStates.FINISHED:
			// stuck in finished state until manually reset
			return { state: matchStates.FINISHED, phase: undefined }
	}
}
