<script lang="ts">
	import { navigate } from 'svelte-tiny-router'
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User } from '../../sanity.types'
	import { fetchUsers, leaveMatch, changeGameState } from '../../utils/sanity'

	let users: User[] = $state([])

	const fetchPlayers = async () => {
		const ids = $currentMatch?.players?.map(player => player._ref) || []
		users = await fetchUsers(ids)
	}

	const handleBeginMatch = async () => {
		if (!$currentMatch) return
		await changeGameState($currentMatch._id, 'active')
	}

	const handleLeaveMatch = async () => {
		if (!$currentMatch) return
		await leaveMatch($currentMatch._id)
		navigate('/')
	}

	$effect(() => {
		fetchPlayers()
	})
</script>

<div>
	<h2>In the Lobby</h2>
	<ul>
		{#each users || [] as user}
			<li>
				{user?.teamName || user?.name}
				{#if user?._id === $currentUser?._id}<button
						type="button"
						class="leave-match-button"
						onclick={handleLeaveMatch}
					>
						Bail out
					</button>{/if}
			</li>
		{/each}
	</ul>
	<button type="button" class="begin-match-button" onclick={handleBeginMatch}>Let's play!</button>
</div>

<style>
	.begin-match-button {
		padding: 1rem 2rem 1rem 2rem;
		font-size: 8rem;
	}
</style>
