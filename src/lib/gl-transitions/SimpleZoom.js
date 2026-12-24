// Written by scripts/gl-transitions.js, from gl-transitions 3.7.0. Not to be edited here.

/** Zooms into the outgoing image, then fades to the incoming one. */
export const SimpleZoom = {
	params: /** @type {const} */ ({
		/** Part of the transition spent zooming. From 0.2 to 1. */
		zoom_quickness: { type: 'float', default: 0.8 }
	}),
	glsl: `// Author: 0gust1
// License: MIT
// Description: Zooms into the outgoing image, then fades to the incoming one
// Tags: zoom, fade

// @range(0.2, 1) Part of the transition spent zooming
uniform float zoom_quickness; // = 0.8
vec2 zoom(vec2 uv, float amount) {
  return 0.5 + ((uv - 0.5) * (1.0-amount));	
}

vec4 transition (vec2 uv) {
  float nQuick = clamp(zoom_quickness,0.2,1.0);
  return mix(
    getFromColor(zoom(uv, smoothstep(0.0, nQuick, progress))),
    getToColor(uv),
   smoothstep(nQuick-0.2, 1.0, progress)
  );
}`
};
