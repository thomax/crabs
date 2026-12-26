// Scoring at the end of a match (README: Scoring points)
import type { Match, ScoreEntry } from '../shared/sanity.types.ts'
import type { SimCrab } from '../shared/sim/index.ts'
import type { MatchConfig } from '../shared/matchSim.ts'

type ScoreRules = Pick<MatchConfig, 'scoreFinishPoints' | 'scoreLastCrabBonus' | 'scoreMostCrabsBonus'>

// One score entry per player, in player order:
// - finish points go to the first safe crabs (100, 80, 60… for the 1st, 2nd, 3rd…)
// - the last-crab bonus goes to the last crab to reach the ship
// - the most-crabs bonus goes to every team that ties for the most safe crabs
export const computeScore = (
	safeCrabs: SimCrab[],
	players: NonNullable<Match['players']>,
	rules: ScoreRules
): ({ _key: string } & ScoreEntry)[] => {
	const points = new Map<string, number>()
	const crabsSaved = new Map<string, number>()
	const add = (team: string, amount: number) => points.set(team, (points.get(team) ?? 0) + amount)

	safeCrabs.forEach((crab, i) => {
		crabsSaved.set(crab.team, (crabsSaved.get(crab.team) ?? 0) + 1)
		const finishPoints = rules.scoreFinishPoints[i]
		if (finishPoints) add(crab.team, finishPoints)
	})
	const lastCrab = safeCrabs.at(-1)
	if (lastCrab) add(lastCrab.team, rules.scoreLastCrabBonus)
	const most = Math.max(0, ...crabsSaved.values())
	if (most > 0) {
		for (const [team, saved] of crabsSaved) if (saved === most) add(team, rules.scoreMostCrabsBonus)
	}

	return players.flatMap(player => {
		const userId = player.user?._ref
		if (!userId) return []
		return [
			{
				_key: userId,
				_type: 'scoreEntry' as const,
				user: { _type: 'reference' as const, _ref: userId },
				points: points.get(userId) ?? 0,
				crabsSaved: crabsSaved.get(userId) ?? 0,
			},
		]
	})
}
