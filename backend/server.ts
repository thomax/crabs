// https://expressjs.com/en/starter/examples.html
import { env } from './src/env.ts' // first, so a missing variable fails before anything else starts
import express from 'express'
import type { Request } from 'express'
import passport from 'passport'
import session from 'express-session'
import cors from 'cors'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { oauthToSanity, generateSlug, errorMessage } from './src/utils.ts'
import {
	createUser,
	getUser,
	getMatch,
	getMatches,
	joinMatch,
	leaveMatch,
	createMatch,
	listenToMatch,
	fetchUsersByIds,
} from './src/sanity.ts'
import { randomUUID } from 'node:crypto'
import { matchStates } from './src/shared/constants.ts'
import { chooseMap } from './src/game/content.ts'
import { ensureRunning, GameError, startMatch, watchMatch } from './src/game/runner.ts'
import type { Match } from './src/shared/sanity.types.ts'
import type { NewMatch } from './src/sanity.ts'
import type { User as SanityUser } from './src/shared/sanity.types.ts'

// req.user is the logged-in Sanity user (the session stores only its _id)
declare global {
	namespace Express {
		interface User extends SanityUser {}
	}
}

const corsOptions = {
	origin: env.frontendOrigin,
	credentials: true,
}
// Create server
const app = express()
// Middleware
app.use(express.static('public'))
app.use(express.json())
app.use(session({ secret: env.sessionSecret, resave: false, saveUninitialized: true }))
app.use(passport.initialize())
app.use(passport.session())
app.use(cors(corsOptions)) // https://expressjs.com/en/resources/middleware/cors.html

passport.serializeUser((user, done) => {
	done(null, user._id)
})
passport.deserializeUser(async (id: unknown, done) => {
	// Sessions from before this change hold a Google profile, not an _id: treat them as logged out
	if (typeof id !== 'string') {
		return done(null, false)
	}
	try {
		const user = await getUser({ _id: id })
		done(null, user ?? false) // false = user was deleted, so log out
	} catch (error) {
		done(error)
	}
})

// Google OAuth Strategy setup
passport.use(
	new GoogleStrategy(
		{
			clientID: env.googleClientId,
			clientSecret: env.googleClientSecret,
			callbackURL: `${env.serverOrigin}/auth/google/callback`,
		},
		async (accessToken, refreshToken, profile, done) => {
			// Find or create the Sanity user for this Google account; it becomes req.user
			try {
				const newUser = oauthToSanity(profile)
				const existingUser = await getUser({ email: newUser.email })
				if (existingUser) {
					return done(null, existingUser)
				}
				console.log('User didnt exist, creating')
				return done(null, await createUser(newUser))
			} catch (error) {
				return done(error as Error)
			}
		}
	)
)

const getAuthorizedUser = (req: Request) => (req.isAuthenticated() ? req.user : null)

// Routes
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }))

app.get(
	'/auth/google/callback',
	passport.authenticate('google', { failureRedirect: env.frontendOrigin }),
	(req, res) => {
		res.redirect(env.frontendOrigin)
	}
)

// Get current user
app.get('/auth/user', (req, res) => {
	if (req.isAuthenticated()) {
		return res.json(req.user)
	} else {
		return res.status(401).json({ error: 'Unauthorized' })
	}
})

// Get all matches for user
app.get('/matches', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	try {
		const matches = await getMatches({ userId: user._id })
		return res.json(matches)
	} catch (error) {
		return res.status(500).json({ error: errorMessage(error) })
	}
})

// Get a specific match by ID
app.get('/matches/:matchId', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const { matchId } = req.params
	try {
		const match = await getMatch({ _id: matchId })
		if (match) {
			return res.json(match)
		} else {
			return res.status(404).json({ error: 'Match not found' })
		}
	} catch (error) {
		return res.status(500).json({ error: errorMessage(error) })
	}
})

// Stream a match as Server-Sent Events: the current match first, then every change to it.
// Each message's data is the whole match as JSON, or null if it was deleted.
app.get('/matches/:matchSlug/stream', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const { matchSlug } = req.params
	let match
	try {
		match = await getMatch({ slug: matchSlug })
	} catch (error) {
		return res.status(500).json({ error: errorMessage(error) })
	}
	if (!match) {
		return res.status(404).json({ error: 'Match not found' })
	}

	res.writeHead(200, {
		'Content-Type': 'text/event-stream',
		'Cache-Control': 'no-cache',
		Connection: 'keep-alive',
	})
	const send = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`)

	// Once the match is active, send what it's played with (config, cards, map) as a `setup` event.
	// This also resumes the match if it isn't running (it only runs while someone watches).
	let setupSent = false
	const sendSetup = async (current: Match | null) => {
		if (setupSent || current?.state !== matchStates.ACTIVE) return
		setupSent = true
		const setup = await ensureRunning(current._id)
		if (setup) {
			res.write(`event: setup\ndata: ${JSON.stringify(setup)}\n\n`)
		} else {
			setupSent = false
		}
	}
	const onMatch = (current: Match | null) => {
		send(current)
		void sendSetup(current)
	}

	const stopWatching = watchMatch(match._id)
	onMatch(match)
	const stopListening = listenToMatch(match._id, onMatch)
	// A comment line every 25s keeps proxies and the browser from closing an idle connection
	const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000)
	req.on('close', () => {
		clearInterval(heartbeat)
		stopListening()
		stopWatching()
	})
})

// Create match endpoint
app.post('/matches', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	try {
		const seed = randomUUID()
		const match: NewMatch = {
			_type: 'match',
			slug: {
				_type: 'slug',
				current: generateSlug(),
			},
			map: { _type: 'reference', _ref: await chooseMap(seed) },
			state: matchStates.LOBBY,
			seed,
		}
		const createdMatch = await createMatch(match)
		return res.json(await joinMatch(createdMatch._id, user))
	} catch (error) {
		return res.status(500).json({ error: errorMessage(error) })
	}
})

// Join match endpoint
app.post('/matches/:matchId/join', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const { matchId } = req.params
	try {
		const match = await joinMatch(matchId, user)
		return res.json(match)
	} catch (error) {
		return res.status(400).json({ error: errorMessage(error) })
	}
})

// Leave match endpoint
app.post('/matches/:matchId/leave', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const { matchId } = req.params
	try {
		const match = await leaveMatch(matchId, user._id)
		return res.json(match)
	} catch (error) {
		return res.status(400).json({ error: errorMessage(error) })
	}
})

// Start a match: only for its players, and only from the lobby. The match then runs on the server;
// clients follow it on the match stream.
app.post('/matches/:matchId/start', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const { matchId } = req.params
	try {
		await startMatch(matchId, user._id)
		return res.status(204).end()
	} catch (error) {
		console.error(`Couldn't start match ${matchId}`, error)
		const status = error instanceof GameError ? error.status : 500
		return res.status(status).json({ error: errorMessage(error) })
	}
})

// Fetch users by ids
app.get('/users', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const ids = (req.query.ids as string)?.split(',') || []
	try {
		if (ids.length === 0) {
			// If no IDs are provided, return an empty array
			return res.json([])
		}
		const users = await fetchUsersByIds(ids)
		return res.json(users)
	} catch (error) {
		return res.status(500).json({ error: errorMessage(error) })
	}
})

app.listen(env.port, () => {
	console.log(`Server listening on port ${env.port} (public origin ${env.serverOrigin})`)
})
