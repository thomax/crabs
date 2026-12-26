/// <reference types="svelte" />
/// <reference types="vite/client" />

// Variables from frontend/.env (see .env.example)
interface ImportMetaEnv {
	readonly VITE_SERVER_ORIGIN?: string
}

interface ImportMeta {
	readonly env: ImportMetaEnv
}
