<script lang="ts">
	import type { Snippet } from 'svelte'
	import type { HTMLAnchorAttributes } from 'svelte/elements'
	import { navigate } from 'svelte-tiny-router'

	// svelte-tiny-router has no Link component: this <a> navigates client-side instead of reloading the page
	const { to, children, ...rest }: { to: string; children: Snippet } & HTMLAnchorAttributes = $props()

	const handleClick = (event: MouseEvent) => {
		// Let the browser handle ctrl/cmd/shift-click (new tab/window) and non-left clicks
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return
		}
		event.preventDefault()
		navigate(to)
	}
</script>

<a href={to} {...rest} onclick={handleClick}>{@render children()}</a>
