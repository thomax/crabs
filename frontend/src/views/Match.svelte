<script lang="ts">
	import { currentMatch } from '../stores/data'
	import { subscribeToMatch } from '../utils/sanity'
	import { matchStates } from '../shared/constants'

	import Lobby from '../components/game-states/Lobby.svelte'
	import Active from '../components/game-states/Active.svelte'
	import Finished from '../components/game-states/Finished.svelte'

	const {
		matchSlug,
	}: {
		matchSlug: string
	} = $props()

	let isLoading = $state(true)

	let matchState = $derived<string | undefined>($currentMatch?.state)

	// The stream sends the current match first, then every change; reopened when matchSlug changes
	$effect(() => {
		isLoading = true
		return subscribeToMatch(
			matchSlug,
			match => {
				$currentMatch = match
				isLoading = false
			},
			() => {
				isLoading = false
			}
		)
	})
</script>

{#if isLoading}
	<div>Loading match...</div>
{:else if $currentMatch && $currentMatch.slug.current === matchSlug}
	<h1>Match [{matchSlug}]</h1>
	{#if matchState === matchStates.LOBBY}
		<Lobby match={$currentMatch} />
	{:else if matchState === matchStates.ACTIVE}
		<Active match={$currentMatch} />
	{:else if matchState === matchStates.FINISHED}
		<Finished match={$currentMatch} />
	{/if}
{:else}
	<h1>404</h1>
	<div>No match by slug: {matchSlug}</div>
{/if}
