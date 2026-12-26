import { user } from './user'
import { match, scoreEntry, worldState, crab } from './match'
import { eventCard, effect } from './eventCard'
import { player, playedCard, target } from './player'
import { gameConfig } from './gameConfig'
import { map } from './map'

export const schemaTypes = [
	crab,
	effect,
	eventCard,
	gameConfig,
	map,
	match,
	player,
	playedCard,
	scoreEntry,
	target,
	user,
	worldState,
]
