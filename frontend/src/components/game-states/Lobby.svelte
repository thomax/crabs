<script lang="ts">
	import { navigate } from 'svelte-tiny-router'
	import { currentUser } from '../../stores/data'
	import type { User, Match } from '../../shared/sanity.types'
	import { fetchUsers, leaveMatch, startMatch } from '../../utils/sanity'

	const {
		match,
	}: {
		match: Match
	} = $props()

	let users: User[] = $state([])
	let startError: string | null = $state(null)

	const fetchPlayers = async () => {
		const ids = match.players?.flatMap(player => (player.user ? [player.user._ref] : [])) || []
		users = await fetchUsers(ids)
	}

	const handleBeginMatch = async () => {
		startError = await startMatch(match._id)
	}

	const handleLeaveMatch = async () => {
		await leaveMatch(match._id)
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
	{#if startError}<p class="text-danger">{startError}</p>{/if}
</div>

<style>
	.begin-match-button {
		padding: 1rem 2rem 1rem 2rem;
		font-size: 8rem;
	}
</style>
