// Environment variables the frontend reads (Vite inlines them at build time)

const serverOriginEnv = import.meta.env.VITE_SERVER_ORIGIN
if (!serverOriginEnv) {
	throw new Error('Missing environment variable VITE_SERVER_ORIGIN (see frontend/.env.example)')
}

// Where the backend is reachable, without a trailing slash
export const serverOrigin = serverOriginEnv.replace(/\/+$/, '')
