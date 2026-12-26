import { defineField, defineType } from 'sanity'

export const target = defineType({
	name: 'target',
	title: 'Target',
	type: 'object',
	description: 'X/Y coordinates of the target point/area.',
	fields: [
		defineField({
			name: 'x',
			title: 'X position',
			type: 'number',
		}),
		defineField({
			name: 'y',
			title: 'Y position',
			type: 'number',
		}),
	],
})

export const playedCard = defineType({
	name: 'playedCard',
	title: 'Played Card',
	type: 'object',
	description: 'A card that has been played by the player',
	fields: [
		defineField({
			name: 'card',
			title: 'Card',
			type: 'eventCard',
			description: 'The event card that was played',
		}),
		defineField({
			name: 'target',
			title: 'Target',
			type: 'target',
			description: 'The target coordinates for the played card',
		}),
		defineField({
			name: 'queuedAt',
			title: 'Queued at',
			type: 'number',
			description: 'The timestamp when the card was queued for activation',
		}),
	],
})

export const player = defineType({
	name: 'player',
	title: 'Player',
	type: 'object',
	fields: [
		defineField({
			name: 'user',
			type: 'reference',
			to: { type: 'user' },
		}),
		defineField({
			name: 'teamName',
			type: 'string',
		}),
		defineField({
			name: 'teamColor',
			type: 'string',
		}),
		defineField({
			name: 'pickedCards',
			type: 'array',
			of: [{ type: 'reference', to: { type: 'eventCard' } }],
		}),
		defineField({
			name: 'playedCards',
			type: 'array',
			of: [{ type: 'reference', to: { type: 'eventCard' } }],
		}),
		defineField({
			name: 'isReady',
			type: 'boolean',
			description: 'Indicates whether the player is ready, used to determine if the game can proceed',
		}),
	],
})
