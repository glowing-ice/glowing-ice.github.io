<script>
	import { log } from './log.js';

	let { name } = $props();

	// svelte-ignore state_referenced_locally
	log.push(`renders ${name}`);
</script>

<h1>{name}</h1>

<style>
	/* Long enough to scroll. */
	h1 {
		height: 3000px;
	}
</style>
