import { resolve } from '$app/paths';

/*
 * Where the docs stand in the app.
 */

/** The route id of the docs' layout, which is also the scope of its Glowing Ice. */
export const DOCS = '/(docs)';

/**
 * The address of a docs page: `hrefOf()` is the guide, `hrefOf('demo/floe')` a form of ice.
 * @param {string} [page]
 * @returns {string}
 */
export const hrefOf = (page = '') => resolve(/** @type {any} */ (`/${page}`));
