import { resolve } from '$app/paths';

/*
 * Where the docs stand in the app.
 */

/** The route id of the docs' layout, which is also the scope of its PageTransitions. */
export const DOCS = '/(docs)';

/**
 * An address on this site: `hrefOf()` is the landing page, `hrefOf('guide')` the guide, and
 * `hrefOf('demo/floe')` a form of ice.
 * @param {string} [page]
 * @returns {string}
 */
export const hrefOf = (page = '') => resolve(/** @type {any} */ (`/${page}`));
