// GENERATED: copied from backend/src/shared by frontend/scripts/sync-shared.js. Edit the original there.
// Seeded pseudo-random numbers. Integer math only (Math.imul and bit operations are exact in
// every JS engine), so the same seed gives the same sequence on the server and all clients.

// Hashes a string into four 32-bit seeds (cyrb128)
const hashSeed = (text: string): [number, number, number, number] => {
	let h1 = 1779033703
	let h2 = 3144134277
	let h3 = 1013904242
	let h4 = 2773480762
	for (let i = 0; i < text.length; i++) {
		const k = text.charCodeAt(i)
		h1 = h2 ^ Math.imul(h1 ^ k, 597399067)
		h2 = h3 ^ Math.imul(h2 ^ k, 2869860233)
		h3 = h4 ^ Math.imul(h3 ^ k, 951274213)
		h4 = h1 ^ Math.imul(h4 ^ k, 2716044179)
	}
	h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067)
	h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233)
	h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213)
	h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179)
	h1 ^= h2 ^ h3 ^ h4
	h2 ^= h1
	h3 ^= h1
	h4 ^= h1
	return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0]
}

export type Prng = {
	// Float in [0, 1)
	next: () => number
	// Integer in [0, max)
	int: (max: number) => number
	// New array in random order (Fisher–Yates)
	shuffle: <T>(items: readonly T[]) => T[]
}

// One generator per purpose and round, e.g. createPrng(match.seed, 'offered-cards', round),
// so draws for one purpose never shift the sequence of another.
export const createPrng = (seed: string, ...scope: (string | number)[]): Prng => {
	let [a, b, c, d] = hashSeed([seed, ...scope].join(':'))
	// sfc32
	const nextUint = () => {
		a >>>= 0
		b >>>= 0
		c >>>= 0
		d >>>= 0
		const t = (a + b) | 0
		a = b ^ (b >>> 9)
		b = (c + (c << 3)) | 0
		c = (c << 21) | (c >>> 11)
		d = (d + 1) | 0
		const result = (t + d) | 0
		c = (c + result) | 0
		return result >>> 0
	}
	const next = () => nextUint() / 4294967296
	const int = (max: number) => Math.floor(next() * max)
	const shuffle = <T>(items: readonly T[]) => {
		const result = items.slice()
		for (let i = result.length - 1; i > 0; i--) {
			const j = int(i + 1)
			const tmp = result[i] as T
			result[i] = result[j] as T
			result[j] = tmp
		}
		return result
	}
	return { next, int, shuffle }
}
