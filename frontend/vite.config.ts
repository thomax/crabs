import { defineConfig, type Plugin } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { watchShared } from './scripts/sync-shared.js'

// Keeps src/shared in step with backend/src/shared while the dev server runs.
// (`npm run dev` and `npm run build` also sync once up front, via predev/prebuild.)
const syncSharedPlugin = (): Plugin => ({
	name: 'sync-shared',
	apply: 'serve',
	configureServer(server) {
		const stopWatching = watchShared()
		server.httpServer?.once('close', stopWatching)
	},
})

// https://vite.dev/config/
export default defineConfig({
	plugins: [syncSharedPlugin(), svelte()],
})
