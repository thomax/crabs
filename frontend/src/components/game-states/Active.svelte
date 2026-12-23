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

	let matchActiveState = $derived<string | undefined>(match.state === 'active' ? match.activeState : undefined)
</script>

<div>
	{#if matchActiveState === 'sim'}
		<ActiveSim {match} />
	{:else if matchActiveState === 'pick'}
		<ActivePick {match} />
	{:else if matchActiveState === 'play'}
		<ActivePlay {match} />
	{:else}
		<p>Unknown active state: {matchActiveState}</p>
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
