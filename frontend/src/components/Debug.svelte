<script lang="ts">
	import { currentUser, currentMatch, allMatches } from '../stores/data'
</script>

<div class="debug-info">
	<h2>Debug Info</h2>
	<h3>User</h3>
	<pre>{JSON.stringify($currentUser, null, 2)}</pre>
	<h3>Current Match</h3>
	<pre> 
		{JSON.stringify($currentMatch, null, 2)}
	</pre>
	<h3>All Matches</h3>
	<pre> 
		{JSON.stringify($allMatches, null, 2)}
	</pre>
</div>

<style>
	.debug-info {
		background-color: #ababab;
		padding: 1rem;
	}
	pre {
		background-color: #eee;
		padding: 0.5rem;
		border-radius: 4px;
		overflow-x: auto;
	}
</style>
