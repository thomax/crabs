<script lang="ts">
	import { currentUser } from '../stores/data'

	const handleLoginWithGoogle = () => {
		window.location.href = 'http://localhost:3000/auth/google'
	}
</script>

{#if $currentUser}
	<h1>Profile</h1>
	<div>Name: {$currentUser.name}</div>
	<div>Email: {$currentUser.email}</div>
{:else}
	<button type="button" class="btn btn-info" onclick={handleLoginWithGoogle}>Log in with Google</button>
{/if}
