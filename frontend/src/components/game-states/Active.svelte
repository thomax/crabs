<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User, Match } from '../../sanity.types'

	const {
		match,
	}: {
		match: Match
	} = $props()

	let gameState = $derived<string | undefined>(match.state)
	let gameStateActive = $derived<string | undefined>(match.state === 'active' ? match.activeState : undefined)
</script>

<div>
	<h2>Active</h2>
	<pre>{JSON.stringify(match, null, 2)}</pre>
</div>

<style>
	pre {
		background-color: #eee;
		padding: 0.5rem;
		border-radius: 4px;
		overflow-x: auto;
	}
</style>
