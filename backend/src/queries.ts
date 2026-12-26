// Queries for the content a match runs on: game config, event cards and maps.
// They're wrapped in defineQuery because their projections change the shape: `npm run typegen` in
// sanity-studio generates their result types (e.g. GameConfigQueryResult) in shared/sanity.types.ts.
// The client reads the published perspective, so drafts in Studio never reach a match.
import { defineQuery } from 'groq'

// The game config. There's one gameConfig document; should there be more, the oldest wins.
// Images become {url, width, height}, so clients can draw them and the sim can size the ship.
export const gameConfigQuery = defineQuery(`*[_type == "gameConfig"] | order(_createdAt asc)[0]{
	_id,
	crabsPerPlayer,
	maxRounds,
	crabSpeed,
	tideRise,
	simPhaseDuration,
	pickPhaseDuration,
	playPhaseDuration,
	numberOfCardsOnOffer,
	numberOfCardsToPick,
	numberOfCardsToPlay,
	scoreFinishPoints,
	scoreMostCrabsBonus,
	scoreLastCrabBonus,
	gravity,
	crabSize,
	"crabSprite": crabSprite.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height},
	"shipSprite": shipSprite.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height},
	"backgroundImages": backgroundImages[].asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height}
}`)

// Every published event card, in a fixed order so seeded draws pick the same cards everywhere
export const eventCardsQuery = defineQuery(`*[_type == "eventCard"] | order(_id asc){
	_id,
	name,
	description,
	targetType,
	areaDimensions,
	duration,
	effects,
	"symbol": symbol.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height},
	"sprite": sprite.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height}
}`)

// One map, with its terrain image
export const mapQuery = defineQuery(`*[_type == "map" && _id == $id][0]{
	_id,
	name,
	initialTideHeight,
	"terrain": terrain.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height}
}`)

// Maps new matches can be played on, in a fixed order for the seeded choice
export const publicMapIdsQuery = defineQuery(`*[_type == "map" && availability == "public"] | order(_id asc)._id`)
