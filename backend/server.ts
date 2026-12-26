// https://expressjs.com/en/starter/examples.html
import 'dotenv/config' // must be first, so env vars are loaded before other modules read them
import express from 'express'
import type { Request } from 'express'
import passport from 'passport'
import session from 'express-session'
import cors from 'cors'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { oauthToSanity, generateSlug, requireEnv, errorMessage } from './src/utils.ts'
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
	changeGameState,
} from './src/sanity.ts'
import { matchStates, matchPhases } from './src/shared/constants.ts'
import type { NewMatch } from './src/sanity.ts'
import type { User as SanityUser } from './src/shared/sanity.types.ts'

// req.user is the logged-in Sanity user (the session stores only its _id)
declare global {
	namespace Express {
		interface User extends SanityUser {}
	}
}

const frontendOrigin = 'http://localhost:5173'
const serverPort = 3000
const serverOrigin = 'http://localhost:' + serverPort
const corsOptions = {
	origin: frontendOrigin,
	credentials: true,
}
// Create server
const app = express()
// Middleware
app.use(express.static('public'))
app.use(express.json())
app.use(session({ secret: requireEnv('SESSION_SECRET'), resave: false, saveUninitialized: true }))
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
			clientID: requireEnv('GOOGLE_CLIENT_ID'),
			clientSecret: requireEnv('GOOGLE_CLIENT_SECRET'),
			callbackURL: `${serverOrigin}/auth/google/callback`,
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

app.get('/auth/google/callback', passport.authenticate('google', { failureRedirect: '/' }), (req, res) => {
	res.redirect(frontendOrigin)
})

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
	send(match)

	const stopListening = listenToMatch(match._id, send)
	// A comment line every 25s keeps proxies and the browser from closing an idle connection
	const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000)
	req.on('close', () => {
		clearInterval(heartbeat)
		stopListening()
	})
})

// Create match endpoint
app.post('/matches', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	try {
		const match: NewMatch = {
			_type: 'match',
			slug: {
				_type: 'slug',
				current: generateSlug(),
			},
			state: matchStates.LOBBY,
		}
		const createdMatch = await createMatch(match)
		await joinMatch(createdMatch._id, user._id)
		return res.json(createdMatch)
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
		const match = await joinMatch(matchId, user._id)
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
		return res.status(500).json({ error: errorMessage(error) })
	}
})

app.post('/matches/:matchId/state', async (req, res) => {
	const user = getAuthorizedUser(req)
	if (!user) {
		return res.status(401).json({ error: 'Unauthorized' })
	}
	const { matchId } = req.params
	const { state } = req.body
	try {
		const match = await changeGameState(matchId, state, undefined)
		return res.json(match)
	} catch (error) {
		return res.status(500).json({ error: errorMessage(error) })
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

app.listen(serverPort, () => {
	console.log(`Server listening on ${serverOrigin}`)
})
