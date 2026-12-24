import { browser } from '$app/env';

/**
 * What has happened, for a test to read: `plays /a` as a rule plays, `asks about /a` as one is asked, and
 * `renders /a` as a page is made.
 */
export const log = [];

if (browser) window.log = log;
