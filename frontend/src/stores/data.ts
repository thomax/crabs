import { writable } from 'svelte/store'
import { fetchUser, fetchMatches } from '../utils/sanity'
import type { Match, User } from '../sanity.types'

// The logged-in Sanity user, from /auth/user
export const currentUser = writable<User | null>(null)
export const currentMatch = writable<Match | null>(null)
export const allMatches = writable<Match[]>([])

// Called once when App.svelte mounts; populates the stores so components can subscribe ($currentUser, $currentMatch, $allMatches)
export const initData = async () => {
	const userData = await fetchUser()
	currentUser.set(userData)
	if (userData) {
		// Fetch matches for the current user
		const matches: Match[] = (await fetchMatches()) ?? []
		allMatches.set(matches)
		currentMatch.set(matches.find(match => match.state !== 'finished') ?? null)
	}
}
