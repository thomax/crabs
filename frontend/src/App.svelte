<script lang="ts">
	import { onMount, type Component } from 'svelte'
	import { Router, Route } from 'svelte-tiny-router'
	import { initData, currentUser } from './stores/data'
	import { loginWithGoogle } from './utils/sanity'

	import Index from './views/Index.svelte'
	import Match from './views/Match.svelte'
	import Profile from './views/Profile.svelte'
	import Link from './components/Link.svelte'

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
			<button type="button" class="btn btn-info" onclick={loginWithGoogle}>Log in with Google</button>
		{/if}
	</nav>

	<main>
		<!-- Cast: the library types `component` as taking no props; Route passes the :matchSlug param as a prop -->
		<Route path="/matches/:matchSlug" component={Match as Component} />
		<Route path="/profile" component={Profile} />
		<Route path="/" component={Index} />
	</main>
</Router>
