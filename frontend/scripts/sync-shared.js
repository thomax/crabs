// Copy shared code from backend/src/shared (source of truth) to frontend/src/shared
// Usage: node scripts/sync-shared.js [--watch]
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, watch, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
export const sourceDir = join(frontendRoot, '../backend/src/shared')
export const targetDir = join(frontendRoot, 'src/shared')

const header =
	'// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.\n'

const targetReadme = `# Generated copy, do not edit

Everything in this folder is copied from \`backend/src/shared\` by \`frontend/scripts/sync-shared.js\`.
Edit the files there; the next \`npm run dev\`, \`build\` or \`check\` in \`frontend\` updates this copy.
`

/**
 * Lists every file under dir, as paths relative to dir.
 * @param {string} dir
 * @returns {string[]}
 */
const listFiles = dir =>
	readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter(entry => entry.isFile())
		.map(entry => relative(dir, join(entry.parentPath, entry.name)))

/**
 * Writes the file only when its content changed, so Vite doesn't reload for nothing.
 * @param {string} path
 * @param {string} content
 */
const writeIfChanged = (path, content) => {
	if (existsSync(path) && readFileSync(path, 'utf8') === content) return false
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
	return true
}

/**
 * Makes targetDir mirror sourceDir. TypeScript files get a "generated" header.
 * The source README is replaced by one saying the folder is a generated copy.
 * @returns {boolean} false if the backend folder isn't there
 */
export const syncShared = () => {
	if (!existsSync(sourceDir)) {
		console.log('sync-shared: backend/src/shared not found, keeping the committed copy')
		return false
	}
	const sourceFiles = listFiles(sourceDir)
	const wanted = new Set(sourceFiles)
	let changed = 0
	for (const file of sourceFiles) {
		const content = file === 'README.md' ? targetReadme : readFileSync(join(sourceDir, file), 'utf8')
		const output = file.endsWith('.ts') ? header + content : content
		if (writeIfChanged(join(targetDir, file), output)) changed++
	}
	// Remove files that no longer exist in the source
	if (existsSync(targetDir)) {
		for (const file of listFiles(targetDir)) {
			if (!wanted.has(file)) {
				rmSync(join(targetDir, file))
				changed++
			}
		}
	}
	if (changed > 0) console.log(`sync-shared: updated ${changed} file(s) in frontend/src/shared`)
	return true
}

/**
 * Re-syncs whenever something in the source folder changes. Returns a function that stops watching.
 * @returns {() => void}
 */
export const watchShared = () => {
	if (!syncShared()) return () => {}
	/** @type {NodeJS.Timeout | undefined} */
	let timer
	const watcher = watch(sourceDir, { recursive: true }, () => {
		// Editors often write a file in several steps: wait for them to settle
		clearTimeout(timer)
		timer = setTimeout(syncShared, 50)
	})
	return () => {
		clearTimeout(timer)
		watcher.close()
	}
}

// Run directly (not imported by vite.config.ts)
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	if (process.argv.includes('--watch')) {
		watchShared()
		console.log('sync-shared: watching backend/src/shared')
	} else {
		syncShared()
	}
}
