<script lang="ts">
	import { currentUser, allMatches } from '../stores/data'

	const handleLoginWithGoogle = () => {
		window.location.href = 'http://localhost:3000/auth/google'
	}
</script>

{#if $currentUser}
	<h1>Profile</h1>
	<div>Name: {$currentUser.name}</div>
	<div>Email: {$currentUser.email}</div>
	<div>Team Name: {$currentUser.teamName}</div>
	<h2>Matches</h2>
	<ul>
		{#each $allMatches || [] as match}
			<li>{match.slug.current} - {match.state}</li>
		{/each}
	</ul>
{:else}
	<button type="button" class="btn btn-info" onclick={handleLoginWithGoogle}>Log in with Google</button>
{/if}
