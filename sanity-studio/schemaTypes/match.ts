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
			name: 'activeState',
			title: 'Active State',
			type: 'string',
			description: 'When game is active, this field represents the current active state.',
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
			activeState: 'activeState',
		},
		prepare(selection) {
			const { slug, players, state, activeState } = selection
			return {
				title: `${slug.current} [${state}/${activeState || '-'}]`,
				subtitle: `Players: ${players.length}`,
			}
		},
	},
})
