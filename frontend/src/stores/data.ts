import { writable } from 'svelte/store'
import { fetchAuthenticatedUser, fetchMatches } from '../utils/sanity'
import type { Match, User } from '../shared/sanity.types'

// Store which components can subscribe to ($currentUser, $currentMatch, $allMatches)
export const currentUser = writable<User | null>(null)
export const currentMatch = writable<Match | null>(null)
export const allMatches = writable<Match[]>([])

export const refreshMatches = async () => {
	const matches: Match[] = (await fetchMatches()) ?? []
	allMatches.set(matches)
	currentMatch.set(matches.find(match => match.state !== 'finished') ?? null)
}

// Called once when App.svelte mounts
export const initData = async () => {
	const userData = await fetchAuthenticatedUser()
	currentUser.set(userData)
	if (userData) {
		await refreshMatches()
	}
}
