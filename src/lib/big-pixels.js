/**
 * Our own shader: the page's pixels grow until a few fill the screen, those take on the colours of
 * the new page, and they shrink back into it. Each is the average of what it covers.
 *
 * They double in size at each step, so four always become one, and every size is on show equally
 * long.
 */
export const BigPixels = {
	params: /** @type {const} */ ({
		/** How large they get, as a part of the shorter side of what is on screen. */
		biggest: { type: 'float', default: 0.5 },
		/** Whether they grow without steps. */
		smoothly: { type: 'bool', default: false }
	}),
	glsl: `uniform float biggest;
	uniform bool smoothly;

	// The average of the square of this size around a place, both in the picture's own pixels.
	vec4 average(sampler2D page, vec2 middle, float size) {
		vec2 all = vec2(textureSize(page, 0));
		float lod = max(log2(size / 4.0), 0.0);
		vec4 sum = vec4(0.0);
		for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) {
			vec2 at = middle + size * ((vec2(x, y) + 0.5) / 4.0 - 0.5);
			sum += textureLod(page, clamp(at, vec2(0.5), all - 0.5) / all, lod);
		}
		return sum / 16.0;
	}

	vec4 transition(vec2 uv) {
		vec2 all = vec2(textureSize(from, 0));
		float most = biggest * min(all.x, all.y);
		// The sizes there are, down to some 3 to 6 pixels, and the page as it is before them.
		float sizes = 1.0 + max(floor(log2(most / 3.0)), 0.0);
		float grown = 1.0 - abs(2.0 * progress - 1.0);
		float size = smoothly
			? pow(most, grown)
			: most * exp2(min(floor(grown * (sizes + 1.0)), sizes) - sizes);
		bool sharp = smoothly ? size <= 1.0 : grown * (sizes + 1.0) < 1.0;
		if (sharp) return progress < 0.5 ? getFromColor(uv) : getToColor(uv);

		// Laid out from the middle of the screen, where four of them meet at every size.
		vec2 centre = floor(all / 2.0);
		vec2 middle = centre + (floor((uv * all - centre) / size) + 0.5) * size;
		// The pages change over while the pixels are at their biggest.
		float half_way = 0.5 / (sizes + 1.0);
		float changed = smoothstep(0.5 - half_way, 0.5 + half_way, progress);
		if (changed <= 0.0) return average(from, middle, size);
		if (changed >= 1.0) return average(to, middle, size);
		return mix(average(from, middle, size), average(to, middle, size), changed);
	}`
};
