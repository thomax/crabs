<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User } from '../../sanity.types'
	import { fetchUsers } from '../../utils/sanity'

	let users: User[] = $state([])

	const fetchPlayers = async () => {
		const ids = $currentMatch?.players?.map(player => player._ref) || []
		users = await fetchUsers(ids)
	}

	$effect(() => {
		fetchPlayers()
	})
</script>

<div>
	<h2>In the Lobby</h2>
	<ul>
		{#each users || [] as user}
			<li>{user?.teamName || user?.name}</li>
		{/each}
	</ul>
</div>

<style>
</style>
