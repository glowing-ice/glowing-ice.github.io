/*
 * The demo's five pages: forms of new sea ice, smallest first (after the WMO sea-ice
 * nomenclature).
 */

/**
 * @typedef {object} Stage
 * @property {string} slug
 * @property {string} name
 * @property {import('../ice-art.js').IceKind} kind
 * @property {string} size How large it gets, briefly.
 * @property {string} note
 * @property {{ term: string, detail: string }[]} facts
 */

/** @type {Stage[]} */
export const STAGES = [
	{
		slug: 'frazil',
		name: 'Frazil',
		kind: 'frazil',
		size: 'Needles, mm',
		note: 'Fine needles and plates of ice, suspended in the water: the first ice of all.',
		facts: [
			{ term: 'Size', detail: 'Needles and plates a few millimetres across.' },
			{ term: 'Forms', detail: 'In open water cooled below freezing and kept stirring.' },
			{ term: 'Becomes', detail: 'Grease ice, as the crystals clot together at the surface.' }
		]
	},
	{
		slug: 'grease',
		name: 'Grease',
		kind: 'grease',
		size: 'A soupy film',
		note: 'The crystals clot into a soupy layer that barely reflects the light, and the sea turns matt.',
		facts: [
			{ term: 'Size', detail: 'A layer a few centimetres deep, still without a solid crust.' },
			{ term: 'Looks', detail: 'Matt and dark, like oil on the water.' },
			{ term: 'Becomes', detail: 'Nilas in calm water; pancakes in a swell.' }
		]
	},
	{
		slug: 'nilas',
		name: 'Nilas',
		kind: 'nilas',
		size: 'Up to 10 cm',
		note: 'A thin, elastic crust that bends on the swell. Pushed, it rafts over itself in interlocking fingers.',
		facts: [
			{ term: 'Size', detail: 'Up to 10 cm thick; dark under 5 cm, lighter above.' },
			{ term: 'Looks', detail: 'A matt, dark skin on the sea.' },
			{
				term: 'Under pressure',
				detail: 'Finger rafting: tongues of ice slide over and under each other.'
			}
		]
	},
	{
		slug: 'pancake',
		name: 'Pancake',
		kind: 'pancake',
		size: '30 cm to 3 m',
		note: 'Round pads of young ice, their rims raised where they knock against each other.',
		facts: [
			{ term: 'Size', detail: '30 cm to 3 m across, up to about 10 cm thick.' },
			{ term: 'Forms', detail: 'From grease ice or slush, in a swell that keeps it moving.' },
			{ term: 'Becomes', detail: 'A sheet, once the pancakes freeze together.' }
		]
	},
	{
		slug: 'floe',
		name: 'Floe',
		kind: 'floe',
		size: '20 m and more',
		note: 'Any flat piece of sea ice 20 m across or more, with open water in the leads between.',
		facts: [
			{ term: 'Size', detail: 'Small floes from 20 m; giant ones over 10 km across.' },
			{ term: 'Looks', detail: 'White plates, the dark water of the leads between them.' },
			{ term: 'Moves', detail: 'With wind and current, opening leads and closing them.' }
		]
	}
];

/** @param {string | undefined} slug */
export const stageIndex = (slug) => STAGES.findIndex((stage) => stage.slug === slug);
