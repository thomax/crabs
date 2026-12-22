<script lang="ts">
	import { onMount, type Component } from 'svelte'
	import { Router, Route } from 'svelte-tiny-router'
	import { initData } from './stores/data'

	import Index from './views/Index.svelte'
	import Match from './views/Match.svelte'
	import Stats from './views/Stats.svelte'
	import Link from './components/Link.svelte'
	import UserProfile from './components/UserProfile.svelte'

	onMount(() => {
		initData()
	})
</script>

<Router>
	<nav>
		<Link to="/">Home</Link>
		<Link to="/stats">Stats</Link>
	</nav>

	<UserProfile />

	<div>
		<!-- Cast: the library types `component` as taking no props; Route passes the :matchSlug param as a prop -->
		<Route path="/matches/:matchSlug" component={Match as Component} />
		<Route path="/stats" component={Stats} />
		<Route path="/" component={Index} />
	</div>
</Router>
