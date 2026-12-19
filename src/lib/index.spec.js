import { describe, expect, it } from 'vitest';
import { GlowingIce, PageTransitions } from './index.js';

describe('the component', () => {
	it('answers to GlowingIce too', () => {
		expect(PageTransitions).toBeTypeOf('function');
		expect(GlowingIce).toBe(PageTransitions);
	});
});
