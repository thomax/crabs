import { createClient } from '@sanity/client'
import type { Match, User } from './shared/sanity.types.ts'
import { env } from './env.ts'
import { matchStates, teamColors } from './shared/constants.ts'

export const client = createClient({
	projectId: env.sanityProjectId,
	dataset: env.sanityDataset,
	useCdn: false,
	apiVersion: '2026-12-22',
	token: env.sanitySecretToken,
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

export const joinMatch = async (matchIdentifier: string, user: User) => {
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
	const players = match.players ?? []
	if (players.some(player => player.user?._ref === user._id)) {
		return match
	}
	const takenColors = players.map(player => player.teamColor)
	const freeColors = teamColors.filter(color => !takenColors.includes(color))
	if (!freeColors[0]) {
		throw new Error('The match is full')
	}

	// The user's team name and color are their defaults for every match. A user without them gets
	// defaults saved first: "Team <given name>" and the first color free in this match.
	const teamName = user.teamName || `Team ${user.givenName || user.name || 'Crab'}`
	const userColor = user.teamColor || freeColors[0]
	const missingDefaults = {
		...(!user.teamName && { teamName }),
		...(!user.teamColor && { teamColor: userColor }),
	}
	if (Object.keys(missingDefaults).length > 0) {
		await client.patch(user._id).set(missingDefaults).commit()
	}
	// The match copy: the user's color if it's free here, otherwise the first free one
	const teamColor = takenColors.includes(userColor) ? freeColors[0] : userColor

	// Add user to players array. The player's _key is the user id, so leaveMatch can find it.
	// ifRevisionId: two players joining at once can't get the same color
	return client
		.patch(match._id)
		.ifRevisionId(match._rev)
		.setIfMissing({ players: [] })
		.append('players', [
			{
				_type: 'player',
				_key: user._id,
				user: { _type: 'reference', _ref: user._id },
				teamName,
				teamColor,
			},
		])
		.commit<Match>()
}

// Players can only leave in the lobby: once the match starts, their crabs are in the world
export const leaveMatch = async (matchId: string, userId: string) => {
	const match = await getMatch({ _id: matchId })
	if (!match) {
		throw new Error('Unknown match')
	}
	if (match.state !== matchStates.LOBBY) {
		throw new Error('You can only leave a match in the lobby')
	}
	return client
		.patch(matchId)
		.unset([`players[_key == "${userId}"]`])
		.commit<Match>()
}

export const fetchUsersByIds = async (ids: string[]) => {
	return client.fetch<User[]>(usersByIdsQuery, { ids })
}
