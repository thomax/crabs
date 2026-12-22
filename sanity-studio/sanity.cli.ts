import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
	api: {
		projectId: 'dz7jrj26',
		dataset: 'production',
	},
	deployment: {
		autoUpdates: true,
	},
	typegen: {
		// Scan the backend for defineQuery() calls; the generated file is copied to the frontend by `npm run typegen`
		path: '../backend/src/**/*.ts',
		schema: 'schema.json',
		generates: '../backend/src/sanity.types.ts',
		// Plain types only: the frontend copy can't augment @sanity/client, which it doesn't install
		overloadClientMethods: false,
	},
})
