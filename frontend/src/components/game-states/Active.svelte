<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User, Match } from '../../shared/sanity.types'
	import ActiveSim from './ActiveSim.svelte'
	import ActivePick from './ActivePick.svelte'
	import ActivePlay from './ActivePlay.svelte'

	const {
		match,
	}: {
		match: Match
	} = $props()

	let matchPhase = $derived<string | undefined>(match.state === 'active' ? match.phase : undefined)
</script>

<div>
	{#if matchPhase === 'sim'}
		<ActiveSim {match} />
	{:else if matchPhase === 'pick'}
		<ActivePick {match} />
	{:else if matchPhase === 'play'}
		<ActivePlay {match} />
	{:else}
		<p>Unknown active state: {matchPhase}</p>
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
