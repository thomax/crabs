import 'dotenv/config'
import { createClient } from '@sanity/client'
import type { Match, User } from './shared/sanity.types.ts'
import { requireEnv } from './utils.ts'
import { matchStates } from './shared/constants.ts'

export const client = createClient({
	projectId: requireEnv('SANITY_PROJECT_ID'),
	dataset: requireEnv('SANITY_DATASET'),
	useCdn: false,
	apiVersion: '2026-12-22',
	token: process.env.SANITY_SECRET_TOKEN,
})

// Documents as we create them; Sanity adds _id, _rev and the timestamps
type SystemFields = '_id' | '_rev' | '_createdAt' | '_updatedAt'
export type NewUser = Omit<User, SystemFields>
export type NewMatch = Omit<Match, SystemFields>

// https://www.sanity.io/docs/query-cheat-sheet
// These queries return whole documents, so they're typed with the schema types (User, Match).
// Only wrap a query in defineQuery (from groq) if its projection changes the shape; `npm run typegen` then generates its result type.
const userByIdQuery = '*[_type == "user" && _id == $id][0]'
const userByEmailQuery = '*[_type == "user" && email == $email][0]'
const matchesForUserQuery = '*[_type == "match" && $userId in players[].user._ref]'
const matchByIdQuery = '*[_type == "match" && _id == $id][0]'
const matchBySlugQuery = '*[_type == "match" && slug.current == $slug][0]'
const usersByIdsQuery = '*[_type == "user" && _id in $ids]'

export const getUser = async (options: { _id?: string; email?: string }) => {
	const { email, _id } = options
	if (_id) {
		return client.fetch<User | null>(userByIdQuery, { id: _id })
	} else if (email) {
		return client.fetch<User | null>(userByEmailQuery, { email })
	}
	return null
}

export const createUser = async (user: NewUser) => {
	return client.create(user)
}

export const getMatches = async (options: { userId: string }) => {
	const { userId } = options
	return client.fetch<Match[]>(matchesForUserQuery, { userId })
}

export const getMatch = async (options: { _id?: string; slug?: string }) => {
	const { slug, _id } = options
	if (_id) {
		return client.fetch<Match | null>(matchByIdQuery, { id: _id })
	} else if (slug) {
		return client.fetch<Match | null>(matchBySlugQuery, { slug })
	}
	return null
}

// Calls onChange with the latest match each time it changes, or with null if it is deleted.
// Filtering on _id (not slug) keeps Studio drafts (drafts.<id>) out of the stream.
// Returns a function that stops listening.
export const listenToMatch = (matchId: string, onChange: (match: Match | null) => void) => {
	const subscription = client
		.listen<Match>('*[_type == "match" && _id == $id]', { id: matchId }, { includeResult: true, visibility: 'query' })
		.subscribe({
			next: event => {
				if (event.type !== 'mutation') return
				onChange(event.transition === 'disappear' ? null : (event.result ?? null))
			},
			error: error => console.error('Match listener error', error),
		})
	return () => subscription.unsubscribe()
}

export const createMatch = async (match: NewMatch) => {
	return client.create(match)
}

export const joinMatch = async (matchIdentifier: string, userId: string) => {
	const options = matchIdentifier.length === 5 ? { slug: matchIdentifier } : { _id: matchIdentifier }
	const match = await getMatch(options)
	if (!match) {
		throw new Error('Unknown match')
	}
	// Match must be in lobby state to join
	if (match.state !== matchStates.LOBBY) {
		throw new Error('Match is not in the lobby state')
	}

	// silently return match if user already joined
	if (match?.players?.some(player => player.user?._ref === userId)) {
		return match
	}
	// Add user to players array. The player's _key is the user id, so leaveMatch can find it.
	return client
		.patch(match._id)
		.setIfMissing({ players: [] })
		.append('players', [{ _type: 'player', _key: userId, user: { _type: 'reference', _ref: userId } }])
		.commit<Match>()
}

export const leaveMatch = async (matchId: string, userId: string) => {
	return client
		.patch(matchId)
		.unset([`players[_key == "${userId}"]`])
		.commit<Match>()
}

export const changeGameState = async (matchId: string, state: string, phase: string | undefined) => {
	const fields: any = { state: state }
	// only the match.state === 'active' may set a phase
	if (state === 'active') {
		fields['phase'] = phase
	} else {
		delete fields['phase']
	}
	return client.patch(matchId).set(fields).commit<Match>()
}

export const fetchUsersByIds = async (ids: string[]) => {
	return client.fetch<User[]>(usersByIdsQuery, { ids })
}
