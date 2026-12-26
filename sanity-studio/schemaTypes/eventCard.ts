import { uuid } from '@sanity/uuid'
import { defineField, defineType } from 'sanity'

export const effect = defineType({
	name: 'effect',
	type: 'object',
	fields: [
		defineField({
			name: 'category',
			title: 'Category',
			type: 'string',
			description: 'Type of effect',
			options: {
				list: [
					'add-terrain',
					'burrow',
					'change-tide',
					'explode',
					'falling-object',
					'kill',
					'pulse',
					'remove-terrain',
					'spawn',
					'speed',
				],
			},
		}),
		defineField({
			name: 'value',
			title: 'Value',
			type: 'number',
			description: 'Amount/value if needed to resolve the effect',
		}),
	],
})

export const eventCard = defineType({
	name: 'eventCard',
	title: 'Event Card',
	type: 'document',
	fields: [
		defineField({
			name: 'name',
			title: 'Name',
			type: 'string',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'targetType',
			title: 'Target type',
			type: 'string',
			description: 'World, crabs in area, crabs on team.',
			options: {
				list: ['world', 'crabs-area', 'crabs-team'],
			},
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'areaDimensions',
			title: 'Area Dimensions',
			type: 'object',
			description: 'E.g. { x: 100, y: 20 } means the area affected is 100 units wide and 20 units tall.',
			fields: [
				defineField({
					name: 'x',
					title: 'X length',
					type: 'number',
				}),
				defineField({
					name: 'y',
					title: 'Y length',
					type: 'number',
				}),
			],
		}),
		defineField({
			name: 'duration',
			title: 'Duration',
			type: 'string',
			description: 'How long does the event last?',
			options: {
				list: ['instant', 'permanent', 'phase'],
			},
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'effects',
			title: 'Effects',
			type: 'array',
			of: [{ type: 'effect' }],
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'description',
			title: 'Description',
			type: 'text',
			description: 'Explainer of what the event card does',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'symbol',
			title: 'Symbol',
			type: 'image',
			description: 'Visual representation of the event card',
		}),
		defineField({
			name: 'sprite',
			title: 'Sprite',
			type: 'image',
			description: 'For in-game rendering, if applicable',
		}),
	],
})
