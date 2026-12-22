<script lang="ts">
	import { onMount } from 'svelte'
	import { Router, Link, Route } from 'svelte-routing'
	import { initData } from './stores/data'
	import Index from './views/Index.svelte'
	import Match from './views/Match.svelte'
	import Stats from './views/Stats.svelte'
	import UserProfile from './components/UserProfile.svelte'

	let { url = '' }: { url?: string } = $props()

	onMount(() => {
		initData()
	})
</script>

<Router {url}>
	<nav>
		<Link to="/">Home</Link>
		<Link to="/stats">Stats</Link>
	</nav>

	<UserProfile />

	<div>
		<Route path="/matches/:id">
			<Match />
		</Route>
		<Route path="/stats">
			<Stats />
		</Route>
		<Route path="/">
			<Index />
		</Route>
	</div>
</Router>
