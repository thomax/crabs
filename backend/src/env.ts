// All environment variables the backend reads, validated once at startup.
// Import values from here instead of reading process.env elsewhere.
import 'dotenv/config' // loads backend/.env before anything below reads process.env

// Read a required environment variable, failing at startup if it is missing
const requireEnv = (name: string): string => {
	const value = process.env[name]
	if (!value) {
		throw new Error(`Missing environment variable ${name} (see backend/.env.example)`)
	}
	return value
}

// Origins have no trailing slash, so paths can be appended directly
const requireOrigin = (name: string): string => requireEnv(name).replace(/\/+$/, '')

export const env = {
	// Where the frontend is served from: allowed by CORS, and where users land after login
	frontendOrigin: requireOrigin('FRONTEND_ORIGIN'),
	// Where this server is reachable from browsers: the base of the OAuth callback URL
	serverOrigin: requireOrigin('SERVER_ORIGIN'),
	// Port to listen on. Hosts such as Render set PORT themselves.
	port: Number(process.env.PORT) || 3000,

	sessionSecret: requireEnv('SESSION_SECRET'),
	googleClientId: requireEnv('GOOGLE_CLIENT_ID'),
	googleClientSecret: requireEnv('GOOGLE_CLIENT_SECRET'),

	sanityProjectId: requireEnv('SANITY_PROJECT_ID'),
	sanityDataset: requireEnv('SANITY_DATASET'),
	// Write access: the backend creates users and matches
	sanitySecretToken: requireEnv('SANITY_SECRET_TOKEN'),
}
