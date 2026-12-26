// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Seeded random numbers: the same seed gives the same result on the server and all clients.
// seedrandom is pinned to an exact version in both package.json files, so the numbers never change
// under a running match.
import seedrandom from 'seedrandom'

// A number in [0, max), always the same for the same seed. The same seed means the same number, so
// give every draw its own seed, e.g. `${match.seed}:spawn:${crabIndex}`.
// Use Math.floor(randomNumber(…)) for a whole number.
export const randomNumber = (max: number, seed: string) => seedrandom(seed)() * max

// A shuffled copy of items, always the same for the same seed (Fisher–Yates)
export const shuffle = <T>(items: readonly T[], seed: string): T[] => {
	const result = items.slice()
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(randomNumber(i + 1, `${seed}:${i}`))
		const swap = result[i] as T
		result[i] = result[j] as T
		result[j] = swap
	}
	return result
}
