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
	<h2>Active: Sim</h2>
</div>

<style>
</style>
