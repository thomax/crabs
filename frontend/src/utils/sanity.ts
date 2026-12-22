import type { Match } from '../sanity.types'

const serverOrigin = 'http://localhost:3000'

export const fetchUser = async () => {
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
