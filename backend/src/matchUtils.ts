import type { Match } from './sanity.types.ts'
import { matchStates, activeStates } from './constants.ts'

// match.state changes from 'lobby' -> 'active' -> 'finished'
export const nextMatchState = (match: Match): Record<string, string | undefined> => {
	const { state, activeState } = match
	switch (state) {
		case matchStates.LOBBY:
			return { state: matchStates.ACTIVE, activeState: activeStates.SIM }
		case matchStates.ACTIVE:
			// The game loop cycles through 'sim' -> 'pick' -> 'play'
			switch (activeState) {
				case activeStates.SIM:
					return { state: matchStates.ACTIVE, activeState: activeStates.PICK }
				case activeStates.PICK:
					return { state: matchStates.ACTIVE, activeState: activeStates.PLAY }
				case activeStates.PLAY:
					return { state: matchStates.ACTIVE, activeState: activeStates.SIM }
					break
			}
		case matchStates.FINISHED:
			// stuck in finished state until manually reset
			return { state: matchStates.FINISHED, activeState: undefined }
	}
}
