<script lang="ts">
	import { currentMatch } from '../stores/data'
	import { fetchMatch } from '../utils/sanity'

	const {
		matchSlug,
	}: {
		matchSlug: string
	} = $props()

	let isLoading = $state(false)

	const ensureMatch = async () => {
		if (!$currentMatch) {
			isLoading = true
			console.log('Fetching match with slug:', matchSlug)
			const match = await fetchMatch(matchSlug)
			if (match) {
				$currentMatch = match
			}
			isLoading = false
		}
	}

	$effect(() => {
		ensureMatch()
	})
</script>

{#if isLoading}
	<div>Loading match...</div>
{:else if $currentMatch && $currentMatch.slug.current === matchSlug}
	<h1>Match [{matchSlug}]</h1>
	<div>Let's play!!!</div>
{:else}
	<h1>404</h1>
	<div>No match by slug: {matchSlug}</div>
{/if}
