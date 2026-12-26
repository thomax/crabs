<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User, Match } from '../../shared/sanity.types'

	const {
		match,
	}: {
		match: Match
	} = $props()
</script>

<div>
	<h2>Active: Play</h2>
</div>

<style>
	pre {
		background-color: #eee;
		padding: 0.5rem;
		border-radius: 4px;
		overflow-x: auto;
	}
</style>
