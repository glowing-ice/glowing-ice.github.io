<script>
	/*
	 * A drawing of one form of sea ice (ice-art.js), filling whatever box it is given and
	 * cropped to it from the middle. Decorative: the page names and describes the ice.
	 */
	import { H, W, shapesOf } from './ice-art.js';

	/** @type {{ kind: import('./ice-art.js').IceKind, class?: string }} */
	let { kind, class: className } = $props();

	const id = $props.id();
	const frazil = $derived(kind === 'frazil' ? shapesOf('frazil') : null);
	const grease = $derived(kind === 'grease' ? shapesOf('grease') : null);
	const nilas = $derived(kind === 'nilas' ? shapesOf('nilas') : null);
	const pancake = $derived(kind === 'pancake' ? shapesOf('pancake') : null);
	const floe = $derived(kind === 'floe' ? shapesOf('floe') : null);
</script>

<svg
	class={['ice-art', className]}
	viewBox="0 0 {W} {H}"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{id}-water" x1="0" y1="0" x2="0.35" y2="1">
			<stop offset="0" stop-color={kind === 'nilas' ? '#1d4350' : '#0b3a48'} />
			<stop offset="1" stop-color={kind === 'nilas' ? '#122f39' : '#05212a'} />
		</linearGradient>
		<radialGradient id="{id}-light" cx="0.2" cy="0.1" r="0.9">
			<stop offset="0" stop-color="#9fe6f5" stop-opacity="0.22" />
			<stop offset="1" stop-color="#9fe6f5" stop-opacity="0" />
		</radialGradient>
	</defs>

	<rect width={W} height={H} fill="url(#{id}-water)" />

	{#if frazil}
		<g stroke="#d8f4fb" stroke-linecap="round">
			{#each frazil.needles as needle, index (index)}
				<line
					x1={needle.x1}
					y1={needle.y1}
					x2={needle.x2}
					y2={needle.y2}
					stroke-width={needle.width}
					opacity={needle.opacity}
				/>
			{/each}
		</g>
		<g fill="#eefafd">
			{#each frazil.plates as plate, index (index)}
				<polygon points={plate.points} opacity={plate.opacity} />
			{/each}
		</g>
	{:else if grease}
		<g fill="none" stroke="#a9d3df" stroke-linecap="round">
			{#each grease.bands as band, index (index)}
				<path d={band.d} stroke-width={band.width} opacity={band.opacity} />
			{/each}
		</g>
	{:else if nilas}
		<g fill="#2c5967">
			{#each nilas.patches as patch, index (index)}
				<ellipse cx={patch.cx} cy={patch.cy} rx={patch.rx} ry={patch.ry} opacity={patch.opacity} />
			{/each}
		</g>
		<g fill="none" stroke="#3f6b78" stroke-width="0.7">
			{#each nilas.cracks as crack, index (index)}
				<path d={crack} />
			{/each}
		</g>
		{#each nilas.seams as seam, index (index)}
			<g fill="#2f5c6a" opacity="0.85">
				{#each seam.fingers as finger, f (f)}
					<polygon points={finger.points} />
				{/each}
			</g>
			<path d={seam.d} fill="none" stroke="#8fbfcd" stroke-width="0.9" opacity="0.75" />
		{/each}
	{:else if pancake}
		<g fill="#6f9fad" opacity="0.35">
			{#each pancake.slush as grain, index (index)}
				<circle cx={grain.cx} cy={grain.cy} r={grain.r} />
			{/each}
		</g>
		{#each pancake.pads as pad, index (index)}
			<circle cx={pad.cx + 1.5} cy={pad.cy + 2} r={pad.r} fill="#021820" opacity="0.55" />
			<circle cx={pad.cx} cy={pad.cy} r={pad.r} fill="#c4e0e8" />
			<circle cx={pad.cx} cy={pad.cy + pad.r * 0.06} r={pad.r * 0.7} fill="#a9cfda" />
			<circle
				cx={pad.cx}
				cy={pad.cy}
				r={pad.r * 0.92}
				fill="none"
				stroke="#f4fbfd"
				stroke-width={Math.max(1.2, pad.r * 0.16)}
			/>
		{/each}
	{:else if floe}
		<g fill="#cfe7ee" opacity="0.7">
			{#each floe.brash as piece, index (index)}
				<polygon points={piece.points} />
			{/each}
		</g>
		{#each floe.floes as plate, index (index)}
			<polygon
				points={plate.points}
				fill="#eaf6f9"
				fill-opacity={plate.tone}
				stroke="#ffffff"
				stroke-width="1.2"
				stroke-linejoin="round"
			/>
		{/each}
	{/if}

	<rect width={W} height={H} fill="url(#{id}-light)" />
</svg>

<style>
	.ice-art {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
