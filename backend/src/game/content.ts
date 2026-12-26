// Loads what a match is played with from Sanity: game config, event cards and map
import { client } from '../sanity.ts'
import { eventCardsQuery, gameConfigQuery, mapQuery, publicMapIdsQuery } from '../queries.ts'
import type {
	EventCardsQueryResult,
	GameConfigQueryResult,
	MapQueryResult,
	PublicMapIdsQueryResult,
} from '../shared/sanity.types.ts'
import { randomNumber } from '../shared/sim/index.ts'
import type { MatchSetup } from '../shared/matchSim.ts'

// The map a new match is played on: one of the public maps, chosen with the match seed
export const chooseMap = async (seed: string) => {
	const mapIds = await client.fetch<PublicMapIdsQueryResult>(publicMapIdsQuery)
	const mapId = mapIds[Math.floor(randomNumber(mapIds.length, `${seed}:map`))]
	if (!mapId) {
		throw new Error('There are no public maps to play on')
	}
	return mapId
}

export const loadMatchSetup = async (mapId: string): Promise<MatchSetup> => {
	const [config, cards, map] = await Promise.all([
		client.fetch<GameConfigQueryResult>(gameConfigQuery),
		client.fetch<EventCardsQueryResult>(eventCardsQuery),
		client.fetch<MapQueryResult>(mapQuery, { id: mapId }),
	])
	if (!config) {
		throw new Error('There is no gameConfig document')
	}
	if (!map) {
		throw new Error(`Map ${mapId} not found`)
	}
	return { config, cards, map }
}
