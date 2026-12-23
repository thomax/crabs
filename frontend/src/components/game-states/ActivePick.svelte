<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User, Match } from '../../sanity.types'

	const {
		match,
	}: {
		match: Match
	} = $props()
</script>

<div>
	<h2>Active: Pick</h2>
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
