import { defineField, defineType } from 'sanity'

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
			name: 'isReady',
			type: 'boolean',
			description: 'Indicates whether the player is ready, used to determine if the game can proceed',
		}),
	],
})
