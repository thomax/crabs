// Environment variables used by sanity.config.ts (the Studio) and sanity.cli.ts (the CLI).
// The Sanity CLI loads sanity-studio/.env; only SANITY_STUDIO_* variables reach the Studio bundle.

const requireEnv = (name: string, value: string | undefined): string => {
	if (!value) {
		throw new Error(`Missing environment variable ${name} (see sanity-studio/.env.example)`)
	}
	return value
}

// Written out in full (not process.env[name]) so the Studio bundler can inline them
export const projectId = requireEnv('SANITY_STUDIO_PROJECT_ID', process.env.SANITY_STUDIO_PROJECT_ID)
export const dataset = requireEnv('SANITY_STUDIO_DATASET', process.env.SANITY_STUDIO_DATASET)
export const studioTitle = process.env.SANITY_STUDIO_TITLE || 'Crabs'
