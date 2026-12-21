import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
	api: {
		projectId: 'dz7jrj26',
		dataset: 'production',
	},
	deployment: {
		autoUpdates: true,
	},
})
