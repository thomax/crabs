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

<h1>Match [{matchSlug}]</h1>
<div>
	{#if isLoading}
		Loading match...
	{:else if $currentMatch && $currentMatch.slug.current === matchSlug}
		<div>Let's play!!! Match ID: {$currentMatch.slug.current}</div>
	{:else}
		<div>404</div>
	{/if}
</div>
