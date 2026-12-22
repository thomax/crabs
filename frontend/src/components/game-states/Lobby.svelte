<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User } from '../../sanity.types'
</script>

<div>
	<h2>Lobby</h2>
	<h3>Players</h3>
	<ul>
		{#each $currentMatch?.players || [] as user (user._ref)}
			<li>{user?._ref}</li>
		{/each}
	</ul>
</div>

<style>
</style>
