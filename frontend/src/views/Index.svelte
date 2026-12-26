<script lang="ts">
	import { navigate } from 'svelte-tiny-router'
	import { onMount } from 'svelte'
	import { currentMatch, currentUser, refreshMatches } from '../stores/data'
	import { startNewMatch, joinMatch } from '../utils/sanity'
	import type { Match } from '../shared/sanity.types'
	import { matchStates } from '../shared/constants'

	let matchSlug = $state<string | null>(null)
	let errorMessage = $state<string | null>(null)

	// The route component mounts on every visit to "/", so this refreshes whenever we navigate here
	onMount(() => {
		if ($currentUser) refreshMatches()
	})

	const handleStartNewMatch = async () => {
		const match = await startNewMatch()
		console.log('New match!', match)

		if (match) {
			$currentMatch = match
			navigate('/matches/' + match.slug.current, { replace: true })
		}
	}

	const handleJoinMatch = async () => {
		if (!matchSlug) return
		const match = (await joinMatch(matchSlug)) as Match | null
		if (!match) {
			console.error('Failed to join match with ID:', matchSlug)
			errorMessage = `Failed to join match with ID: ${matchSlug}`
			return
		}
		$currentMatch = match
		navigate('/matches/' + match.slug.current, { replace: true })
	}
</script>

<h1>Welcome to crabs 🦀</h1>
{#if $currentUser}
	{#if $currentMatch && $currentMatch.state !== matchStates.FINISHED}
		<div>
			Current match: <a href={'/matches/' + $currentMatch.slug.current}>{$currentMatch.slug.current}</a>
			[{$currentMatch.state}]
		</div>
	{:else}
		<div>
			<button type="button" class="new-match-button" onclick={handleStartNewMatch}>Start New Match</button>
		</div>
		<div class="my-4">OR?!?</div>
		<div>
			<input type="text" placeholder="Enter match ID" class="form-control my-2" bind:value={matchSlug} />
			<button type="button" class="join-match-button" onclick={handleJoinMatch}>Join Match</button>
			{#if errorMessage}
				<div class="text-danger">{errorMessage}</div>
			{/if}
		</div>
	{/if}
{:else}
	Log in to join or start a match.
{/if}

<style>
	.new-match-button {
		padding: 0.5rem 1rem;
		font-size: 3rem;
	}

	.join-match-button {
		padding: 0.5rem 1rem;
		font-size: 3rem;
	}
</style>
