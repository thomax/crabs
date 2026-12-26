import { user } from './user'
import { match, scoreEntry, worldState, crab } from './match'
import { eventCard } from './eventCard'
import { player, playedCard, target } from './player'
import { gameConfig } from './gameConfig'

export const schemaTypes = [
	crab,
	eventCard,
	gameConfig,
	match,
	player,
	playedCard,
	scoreEntry,
	target,
	user,
	worldState,
]
