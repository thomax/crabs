import { uuid } from '@sanity/uuid'
import { defineField, defineType } from 'sanity'

const createSlug = () => uuid().substring(0, 5)

export const match = defineType({
	name: 'match',
	title: 'Match',
	type: 'document',
	fieldsets: [
		{
			name: 'match-state',
			title: 'Danger Zone - match state data',
			options: {
				collapsible: true,
				collapsed: false,
			},
		},
	],
	fields: [
		defineField({
			name: 'slug',
			title: 'Slug',
			type: 'slug',
			description: 'Match can be accessed on /match/the-slug. Also generates a QR-code.',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'state',
			title: 'State',
			type: 'string',
			description: 'The current state of the match. This field is managed by a serverless function.',
			options: {
				list: ['lobby', 'active', 'finished'],
			},
			fieldset: 'match-state',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'phase',
			title: 'Phase',
			type: 'string',
			description: 'When game is active, this field represents the current phase of the game loop.',
			options: {
				list: ['sim', 'pick', 'play'],
			},
			fieldset: 'match-state',
		}),
		defineField({
			name: 'players',
			title: 'Players',
			type: 'array',
			of: [{ type: 'reference', to: { type: 'user' } }],
			description: 'Users who have joined the match. This field is managed by a serverless function',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'seed',
			title: 'Seed',
			type: 'string',
			description: 'A random number used as the seed for the match.',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'worldState',
			title: 'World state',
			type: 'array',
			of: [{ type: 'object' }],
			description: 'The current terrain shape. Coordinates for all crabs. The water level.',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'score',
			title: 'Score',
			type: 'array',
			of: [{ type: 'object' }],
			description: 'Each player and their corresponding score.',
		}),
		defineField({
			name: 'startedAt',
			title: 'Started At',
			type: 'datetime',
			description: 'This field is managed by a serverless function.',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'finishedAt',
			title: 'Finished At',
			type: 'datetime',
			description: 'This field is managed by a serverless function.',
			fieldset: 'match-state',
		}),
	],
	initialValue: {
		slug: { current: createSlug() },
		state: 'lobby',
	},
	preview: {
		select: {
			slug: 'slug',
			players: 'players',
			state: 'state',
			phase: 'phase',
		},
		prepare(selection) {
			const { slug, players, state, phase } = selection
			return {
				title: `${slug.current} [${state}/${phase || '-'}]`,
				subtitle: `Players: ${players.length}`,
			}
		},
	},
})
