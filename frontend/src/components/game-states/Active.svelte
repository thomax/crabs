<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User, Match } from '../../sanity.types'
	import ActiveSim from './ActiveSim.svelte'
	import ActivePick from './ActivePick.svelte'
	import ActivePlay from './ActivePlay.svelte'

	const {
		match,
	}: {
		match: Match
	} = $props()

	let gameStateActive = $derived<string | undefined>(match.state === 'active' ? match.activeState : undefined)
</script>

<div>
	<h2>Active</h2>

	{#if gameStateActive === 'sim'}
		<ActiveSim {match} />
	{:else if gameStateActive === 'pick'}
		<ActivePick {match} />
	{:else if gameStateActive === 'play'}
		<ActivePlay {match} />
	{/if}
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
