<script>
	import { PageTransitions } from '#lib';
	import { raw_fade } from '#lib/transitions.js';
	import { log } from '../../log.js';

	let { children } = $props();

	const rules = ['/n/one', '/n/two'].map((id) => ({
		toRouteId: id,
		transition: { function: raw_fade, params: { duration: 100 } },
		onintrostart: () => log.push(`plays ${id}, nested`),
		onoutrostart: () => log.push(`leaves for ${id}, nested`)
	}));
</script>

<PageTransitions {rules} scope="/n">{@render children()}</PageTransitions>
