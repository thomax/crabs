import { uuid } from '@sanity/uuid'
import { defineField, defineType } from 'sanity'

const createSlug = () => uuid().substring(0, 5)

export const scoreEntry = defineType({
	name: 'scoreEntry',
	title: 'Score Entry',
	type: 'object',
	description: 'A teams score entry',
	fields: [
		defineField({
			name: 'user',
			title: 'User',
			type: 'reference',
			to: { type: 'user' },
		}),
		defineField({
			name: 'points',
			title: 'Points',
			type: 'number',
			description: 'Points scored',
		}),
		defineField({
			name: 'crabsSaved',
			title: 'Crabs saved',
			type: 'number',
			description: 'Number of crabs saved',
		}),
	],
})

export const crab = defineType({
	name: 'crab',
	title: 'Crab',
	type: 'object',
	description: 'One crab. Its _key is the crab id.',
	fields: [
		defineField({
			name: 'owner',
			type: 'reference',
			weak: true,
			to: { type: 'user' },
			description: "The owning player's user _id",
		}),
		defineField({ name: 'x', type: 'number' }),
		defineField({ name: 'y', type: 'number' }),
	],
})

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

export const queuedEvent = defineType({
	name: 'queuedEvent',
	title: 'Queued event',
	type: 'object',
	description: 'Event card, at time and target coordinates',
	fields: [
		defineField({
			name: 'card',
			title: 'Card',
			type: 'reference',
			to: { type: 'eventCard' },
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
			description:
				'When, within the sim timeline, is the event scheduled to occur? Milliseconds after start of sim phase.',
		}),
		defineField({
			name: 'owner',
			title: 'Owner',
			type: 'reference',
			to: { type: 'user' },
			description: 'The player who queued the event',
			weak: true,
		}),
	],
})

export const worldState = defineType({
	name: 'worldState',
	title: 'World state',
	type: 'object',
	description: 'Snapshot of the world, written by the server before each sim phase.',
	fields: [
		defineField({
			name: 'terrain',
			type: 'text',
			description: 'Terrain mask, compressed and base64-encoded (format defined in shared/).',
		}),
		defineField({
			name: 'waterLevel',
			type: 'number',
			description: 'Tide height in px above the bottom edge of the map. The ship sits on the water at the right edge.',
		}),
		defineField({
			name: 'crabs',
			type: 'array',
			of: [{ type: 'crab' }],
			description: 'Crabs still alive. Dead crabs are removed.',
		}),
		defineField({
			name: 'safeCrabs',
			type: 'array',
			of: [{ type: 'crab' }],
			description: 'Crabs that reached the ship, in finish order (used for scoring).',
		}),
	],
})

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
			description: 'Match can be accessed by this handle. Also generates a QR-code.',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'map',
			title: 'Map',
			type: 'reference',
			to: { type: 'map' },
			fieldset: 'match-state',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'state',
			title: 'State',
			type: 'string',
			description: 'The current state of the match.',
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
			of: [{ type: 'player' }],
			description: 'Users who have joined the match, and some details about them',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'queuedEvents',
			title: 'Queued Events',
			type: 'array',
			of: [{ type: 'queuedEvent' }],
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
			name: 'round',
			title: 'Round',
			type: 'number',
			description: 'The current round of the match.',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'currentPhaseEndsAt',
			title: 'Current Phase Ends At',
			type: 'datetime',
			description: 'Current phase end time.',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'offeredCards',
			title: 'Cards offered',
			type: 'array',
			of: [{ type: 'reference', to: { type: 'eventCard' } }],
			description: 'Cards presented to the players in the current pick phase.',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'worldState',
			title: 'World state',
			type: 'worldState',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'score',
			title: 'Score',
			type: 'array',
			of: [{ type: 'scoreEntry' }],
			description: 'Each player and their corresponding score.',
		}),
		defineField({
			name: 'startedAt',
			title: 'Started At',
			type: 'datetime',
			fieldset: 'match-state',
		}),
		defineField({
			name: 'finishedAt',
			title: 'Finished At',
			type: 'datetime',
			fieldset: 'match-state',
		}),
	],
	initialValue: () => ({
		slug: { _type: 'slug', current: createSlug() },
		state: 'lobby',
	}),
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
				subtitle: `Players: ${players?.length || 0}`,
			}
		},
	},
})
