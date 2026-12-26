import type { Match } from '../shared/sanity.types'
import { serverOrigin } from './config'

// Full-page redirect to Google; the backend sends the user back to the frontend afterwards
export const loginWithGoogle = () => {
	window.location.href = serverOrigin + '/auth/google'
}

export const fetchAuthenticatedUser = async () => {
	try {
		const response = await fetch(serverOrigin + '/auth/user', { credentials: 'include' })
		if (response.ok) {
			return await response.json()
		} else {
			console.log('User not authenticated')
		}
	} catch (err) {
		console.error('Error fetching user data', err)
	}
	return null
}

export const fetchUsers = async (ids: string[]) => {
	try {
		const response = await fetch(serverOrigin + `/users?ids=${ids.join(',')}`, { credentials: 'include' })
		if (response.ok) {
			return await response.json()
		} else {
			console.log('Failed to fetch users')
		}
	} catch (err) {
		console.error('Error fetching users', err)
	}
	return null
}

export const fetchMatch = async (matchSlug: string): Promise<Match | null> => {
	try {
		const response = await fetch(serverOrigin + `/matches/${matchSlug}`, { credentials: 'include' })
		if (response.ok) {
			return await response.json()
		} else {
			console.log('Match not found')
		}
	} catch (err) {
		console.error('Error fetching match', err)
	}
	return null
}

// Live updates for one match over Server-Sent Events. onMatch gets the current match right away,
// then again on every change (null if it was deleted). onFail runs if the server refuses the stream
// (not found, not logged in); dropped connections reconnect on their own.
// Returns a function that closes the stream.
export const subscribeToMatch = (matchSlug: string, onMatch: (match: Match | null) => void, onFail: () => void) => {
	const events = new EventSource(serverOrigin + `/matches/${matchSlug}/stream`, { withCredentials: true })
	events.onmessage = event => onMatch(JSON.parse(event.data))
	events.onerror = () => {
		// CLOSED means the browser gave up (a non-stream response such as 404); otherwise it is retrying
		if (events.readyState === EventSource.CLOSED) {
			onFail()
		}
	}
	return () => events.close()
}

export const fetchMatches = async () => {
	try {
		const response = await fetch(serverOrigin + '/matches/', { credentials: 'include' })
		if (response.ok) {
			return await response.json()
		} else {
			console.log('No matches')
		}
	} catch (err) {
		console.error('Error fetching matches', err)
	}
	return null
}

export const startNewMatch = async (): Promise<Match | null> => {
	try {
		const response = await fetch(serverOrigin + '/matches/', {
			method: 'POST',
			credentials: 'include',
		})
		if (response.ok) {
			return await response.json()
		} else {
			console.log('Failed to start new match')
		}
	} catch (err) {
		console.error('Error starting new match', err)
	}
	return null
}

export const joinMatch = async (matchId: string): Promise<Match | null> => {
	try {
		const response = await fetch(serverOrigin + `/matches/${matchId}/join`, {
			method: 'POST',
			credentials: 'include',
		})
		if (response.ok) {
			return await response.json()
		} else {
			console.log('Failed to join match')
		}
	} catch (err) {
		console.error('Error joining match', err)
	}
	return null
}

export const leaveMatch = async (matchId: string): Promise<Match | null> => {
	try {
		const response = await fetch(serverOrigin + `/matches/${matchId}/leave`, {
			method: 'POST',
			credentials: 'include',
		})
		if (response.ok) {
			return await response.json()
		} else {
			console.log('Failed to leave match')
		}
	} catch (err) {
		console.error('Error leaving match', err)
	}
	return null
}

// Starts the match. The new state arrives on the match stream, so this only reports failure:
// it returns an error message, or null when the match started.
export const startMatch = async (matchId: string): Promise<string | null> => {
	try {
		const response = await fetch(serverOrigin + `/matches/${matchId}/start`, {
			method: 'POST',
			credentials: 'include',
		})
		if (response.ok) {
			return null
		}
		const body = await response.json().catch(() => null)
		return body?.error ?? `Couldn't start the match (${response.status})`
	} catch (err) {
		console.error('Error starting match', err)
		return "Couldn't reach the server"
	}
}
