import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeScore } from '../src/game/score.ts'
import { toSimQueuedEvents, toSimWorldState, toWorldState } from '../src/shared/matchSim.ts'
import type { MatchCard } from '../src/shared/matchSim.ts'
import type { Match } from '../src/shared/sanity.types.ts'
import type { SimWorldState } from '../src/shared/sim/index.ts'

const rules = { scoreFinishPoints: [100, 80, 60, 40, 20], scoreLastCrabBonus: 50, scoreMostCrabsBonus: 50 }

const player = (userId: string) => ({
	_key: userId,
	_type: 'player' as const,
	user: { _type: 'reference' as const, _ref: userId },
})

const safe = (...teams: string[]) => teams.map((team, i) => ({ id: `c${i}`, team, x: 0, y: 0 }))

const pointsByUser = (entries: ReturnType<typeof computeScore>) =>
	Object.fromEntries(entries.map(entry => [entry.user?._ref, [entry.points, entry.crabsSaved]]))

test('score: finish points, last-crab bonus and most-crabs bonus', () => {
	const score = computeScore(safe('a', 'b', 'a', 'a', 'c', 'b'), [player('a'), player('b'), player('c')], rules)
	assert.deepEqual(pointsByUser(score), {
		a: [100 + 60 + 40 + 50, 3], // 1st, 3rd and 4th, plus the most crabs
		b: [80 + 50, 2], // 2nd, plus the last crab (the 6th, past the finish points)
		c: [20, 1], // 5th
	})
	assert.deepEqual(
		score.map(entry => entry._key),
		['a', 'b', 'c'],
		'one entry per player, in player order'
	)
})

test('score: teams tied for the most safe crabs all get the bonus; no safe crabs scores nothing', () => {
	assert.deepEqual(pointsByUser(computeScore(safe('a', 'b'), [player('a'), player('b')], rules)), {
		a: [100 + 50, 1],
		b: [80 + 50 + 50, 1],
	})
	assert.deepEqual(pointsByUser(computeScore([], [player('a')], rules)), { a: [0, 0] })
})

test('match ↔ sim: world state round-trips through the Sanity shape', () => {
	const world: SimWorldState = {
		terrain: 't1:4:2:2:AAA',
		waterLevel: 28.000000000000004,
		crabs: [{ id: 'c0', team: 'user-a', x: 10.123456789012345, y: 1365.5 }],
		safeCrabs: [{ id: 'c1', team: 'user-b', x: 2540, y: 1400 }],
	}
	const stored = toWorldState(world)
	assert.equal(stored.crabs?.[0]?._key, 'c0')
	assert.equal(stored.crabs?.[0]?.owner?._ref, 'user-a')
	// Through JSON, as Sanity stores it: positions must survive exactly, or clients would desync
	assert.deepEqual(toSimWorldState(JSON.parse(JSON.stringify(stored))), world)
})

test('match ↔ sim: queued events come in player order and skip unknown cards', () => {
	const card = (id: string) => ({ _id: id, name: id, targetType: 'world', duration: 'phase', effects: [] }) as unknown as MatchCard
	const queued = (key: string, owner: string, cardId: string, queuedAt: number) => ({
		_key: key,
		_type: 'queuedEvent' as const,
		owner: { _type: 'reference' as const, _ref: owner },
		card: { _type: 'reference' as const, _ref: cardId },
		target: { _type: 'target' as const, x: 1, y: 2 },
		queuedAt,
	})
	const match = {
		players: [player('p1'), player('p2')],
		queuedEvents: [
			queued('e1', 'p2', 'rush', 100),
			queued('e2', 'p1', 'glue', 100),
			queued('e3', 'p2', 'glue', 50),
			queued('e4', 'p1', 'deleted-card', 10),
		],
	} as unknown as Match
	const events = toSimQueuedEvents(match, [card('rush'), card('glue')])
	assert.deepEqual(
		events.map(event => [event.team, event.card.name, event.queuedAt]),
		[
			['p1', 'glue', 100],
			['p2', 'rush', 100],
			['p2', 'glue', 50],
		]
	)
	assert.deepEqual(events[0]?.target, { x: 1, y: 2 })
})
