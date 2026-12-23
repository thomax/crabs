<script lang="ts">
	import { currentMatch } from '../stores/data'
	import { subscribeToMatch } from '../utils/sanity'

	import Lobby from '../components/game-states/Lobby.svelte'
	import Active from '../components/game-states/Active.svelte'
	import Finished from '../components/game-states/Finished.svelte'

	const {
		matchSlug,
	}: {
		matchSlug: string
	} = $props()

	let isLoading = $state(true)

	let gameState = $derived<string | undefined>($currentMatch?.state)
	let gameStateActive = $derived<string | undefined>(
		$currentMatch?.state === 'active' ? $currentMatch?.activeState : undefined
	)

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
	{#if gameState === 'lobby'}
		<Lobby match={$currentMatch} />
	{:else if gameState === 'active'}
		<Active match={$currentMatch} />
	{:else if gameState === 'finished'}
		<Finished match={$currentMatch} />
	{/if}
{:else}
	<h1>404</h1>
	<div>No match by slug: {matchSlug}</div>
{/if}
