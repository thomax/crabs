import { writable } from 'svelte/store'
import { fetchUser, fetchMatches } from '../utils/sanity'
import type { Match, User } from '../sanity.types'

// Store which components can subscribe to ($currentUser, $currentMatch, $allMatches)
export const currentUser = writable<User | null>(null)
export const currentMatch = writable<Match | null>(null)
export const allMatches = writable<Match[]>([])

// Called once when App.svelte mounts
export const initData = async () => {
	const userData = await fetchUser()
	currentUser.set(userData)
	if (userData) {
		const matches: Match[] = (await fetchMatches()) ?? []
		allMatches.set(matches)
		currentMatch.set(matches.find(match => match.state !== 'finished') ?? null)
	}
}
