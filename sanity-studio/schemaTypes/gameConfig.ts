import { defineField, defineType } from 'sanity'

export const gameConfig = defineType({
	name: 'gameConfig',
	title: 'Game Config',
	type: 'document',
	fields: [
		defineField({
			name: 'name',
			type: 'string',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'crabsPerPlayer',
			type: 'number',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'maxRounds',
			type: 'number',
			description: 'Game ends after this number of rounds',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'crabSpeed',
			type: 'number',
			description: 'Pixels per second',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'tideRise',
			type: 'number',
			description: 'Pixels per sim phase',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'simPhaseDuration',
			type: 'number',
			description: 'Duration of the simulation phase in seconds',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'pickPhaseDuration',
			type: 'number',
			description: 'Duration of the pick phase in seconds',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'playPhaseDuration',
			type: 'number',
			description: 'Duration of the play phase in seconds',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'numberOfCardsOnOffer',
			type: 'number',
			description: 'How many cards can be selected from',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'numberOfCardsToPick',
			type: 'number',
			description: 'From the cards on offer, how many cards can be selected during the pick phase',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'numberOfCardsToPlay',
			type: 'number',
			description: 'From the cards picked, how many can used during play phase',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'scoreFinishPoints',
			type: 'array',
			of: [{ type: 'number' }],
			description: 'Points awarded for finishing positions',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'scoreMostCrabsBonus',
			type: 'number',
			description: 'Points awarded for the last most crabs to finish',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'scoreLastCrabBonus',
			type: 'number',
			description: 'Points awarded for the last crab to finish',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'gravity',
			type: 'number',
			description: 'Gravity in pixels per second squared',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'crabSize',
			type: 'number',
			description: 'Crab size in pixels',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'crabSprite',
			type: 'image',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'shipSprite',
			type: 'image',
			validation: Rule => Rule.required(),
		}),
		defineField({
			name: 'backgroundImages',
			type: 'array',
			of: [{ type: 'image' }],
			description: 'Background images',
			validation: Rule => Rule.required(),
		}),
	],
})
