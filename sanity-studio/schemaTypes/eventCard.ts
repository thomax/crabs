import { uuid } from '@sanity/uuid'
import { defineField, defineType } from 'sanity'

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
			name: 'description',
			title: 'Description',
			type: 'text',
			description: 'What happens?',
			validation: Rule => Rule.required(),
		}),
	],
})
