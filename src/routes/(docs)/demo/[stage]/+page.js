import { error } from '@sveltejs/kit';
import { STAGES, stageIndex } from '../stages.js';

/** Every stage is prerendered. */
export const entries = () => STAGES.map((stage) => ({ stage: stage.slug }));

/** @type {import('./$types').PageLoad} */
export function load({ params }) {
	const index = stageIndex(params.stage);
	if (index < 0) error(404, 'No such stage');
	return { index };
}
