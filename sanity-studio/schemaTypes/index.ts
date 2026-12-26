import { user } from './user'
import { match, queuedEvent, target, scoreEntry, worldState, crab } from './match'
import { eventCard, effect } from './eventCard'
import { player } from './player'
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
	queuedEvent,
	scoreEntry,
	target,
	user,
	worldState,
]
