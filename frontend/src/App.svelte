<script lang="ts">
	import { onMount, type Component } from 'svelte'
	import { Router, Route } from 'svelte-tiny-router'
	import { initData, currentUser } from './stores/data'

	import Index from './views/Index.svelte'
	import Match from './views/Match.svelte'
	import Profile from './views/Profile.svelte'
	import Link from './components/Link.svelte'

	const handleLoginWithGoogle = () => {
		window.location.href = 'http://localhost:3000/auth/google'
	}

	onMount(() => {
		initData()
	})
</script>

<Router>
	<nav>
		<Link to="/">Home</Link>
		{#if $currentUser}
			<Link to="/profile">{$currentUser.givenName?.split(' ')[0]}</Link>
		{:else}
			<button type="button" class="btn btn-info" onclick={handleLoginWithGoogle}>Log in with Google</button>
		{/if}
	</nav>

	<main>
		<!-- Cast: the library types `component` as taking no props; Route passes the :matchSlug param as a prop -->
		<Route path="/matches/:matchSlug" component={Match as Component} />
		<Route path="/profile" component={Profile} />
		<Route path="/" component={Index} />
	</main>
</Router>
