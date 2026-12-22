<script lang="ts">
	import { currentUser, currentMatch } from '../../stores/data'
	import type { User } from '../../sanity.types'
</script>

<div>
	<h2>Finished</h2>
	<pre>{JSON.stringify($currentMatch, null, 2)}</pre>
</div>

<style>
	pre {
		background-color: #eee;
		padding: 0.5rem;
		border-radius: 4px;
		overflow-x: auto;
	}
</style>
