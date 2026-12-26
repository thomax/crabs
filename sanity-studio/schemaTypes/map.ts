import { defineField, defineType } from 'sanity'

export const map = defineType({
	name: 'map',
	title: 'Map',
	type: 'document',
	description: 'A single, playable map',
	fields: [
		defineField({
			name: 'name',
			type: 'string',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'terrain',
			type: 'image',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'initialTideHeight',
			type: 'number',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'availability',
			type: 'string',
			options: {
				list: ['public', 'beta', 'wip'],
			},
			validation: Rule => Rule.required(),
		}),
	],
})
