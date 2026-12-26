import { defineCliConfig } from 'sanity/cli'
import { projectId, dataset } from './env'

export default defineCliConfig({
	api: {
		projectId,
		dataset,
	},
	deployment: {
		autoUpdates: true,
	},
	typegen: {
		// Scan the backend for defineQuery() calls. The output lands in backend/src/shared,
		// which `npm run typegen` then syncs to frontend/src/shared
		path: '../backend/src/**/*.ts',
		schema: 'schema.json',
		generates: '../backend/src/shared/sanity.types.ts',
		// Plain types only: the frontend copy can't augment @sanity/client, which it doesn't install
		overloadClientMethods: false,
	},
})
