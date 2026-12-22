<script lang="ts">
	import { currentUser } from '../stores/data'

	import Debug from './Debug.svelte'

	const handleLoginWithGoogle = () => {
		window.location.href = 'http://localhost:3000/auth/google'
	}
</script>

{#if $currentUser}
	<div>Hello, {$currentUser.givenName}!</div>
{:else}
	<button type="button" class="btn btn-info" onclick={handleLoginWithGoogle}>Log in with Google</button>
{/if}
