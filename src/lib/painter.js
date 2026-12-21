/*
 * Plays a shader between two pictures. The shaders are those of https://gl-transitions.com, or
 * anyone's written to its specification: a function `vec4 transition(vec2 uv)`, which gets
 * `getFromColor`, `getToColor`, `progress` and `ratio`. Nothing here knows about pages.
 */

/**
 * How WebGL is told a setting, by its type in the shader.
 * @satisfies {Record<string, `${1 | 2 | 3 | 4}${'f' | 'i'}`>}
 */
const TOLD_AS = /** @type {const} */ ({
	float: '1f',
	int: '1i',
	bool: '1i',
	vec2: '2f',
	vec3: '3f',
	vec4: '4f',
	ivec2: '2i',
	ivec3: '3i',
	ivec4: '4i'
});

/**
 * A setting's type in a shader. The specification has matrices too, but no shader of the collection
 * does, so the painter can't tell WebGL one.
 * @typedef {keyof typeof TOLD_AS} Type
 */

/**
 * What a setting of a type is given as.
 * @template T
 * @typedef {T extends 'bool' ? boolean
 *   : T extends 'float' | 'int' ? number
 *   : T extends 'vec2' | 'ivec2' ? readonly [number, number]
 *   : T extends 'vec3' | 'ivec3' ? readonly [number, number, number]
 *   : T extends 'vec4' | 'ivec4' ? readonly [number, number, number, number]
 *   : never} Value
 */

/**
 * The settings a shader has, by their names in it.
 * @typedef {{ readonly [name: string]: { readonly type: Type | 'mat2' | 'mat3' | 'mat4', readonly default?: number | boolean | readonly number[] } }} Params
 */

/**
 * A shader and its settings, as the `gl-transitions` package describes one. What else that says of
 * it, such as its author, may be there too.
 * @template {Params} [P=Params]
 * @typedef {{ glsl: string, params: P }} Shader
 */

/**
 * The settings to play a shader with. The ones left out are as its author set them. They are checked
 * if the shader's type says what it has, which one looked up in the `gl-transitions` package doesn't.
 * @template {Params} P
 * @typedef {string extends keyof P
 *   ? { [name: string]: any }
 *   : { -readonly [K in keyof P]?: Value<P[K]['type']> }} Settings
 */

/**
 * Sets up a shader to play between two pictures, on a canvas that already has its size.
 * @template {Params} P
 * @param {HTMLCanvasElement} canvas
 * @param {Shader<P>} shader
 * @param {Settings<P>} given
 * @param {TexImageSource} from
 * @param {TexImageSource} to
 */
export function painter(canvas, { glsl, params }, given, from, to) {
	const gl = canvas.getContext('webgl2');
	if (!gl) throw new Error('there is no WebGL 2');
	const program = gl.createProgram();
	const vertex = `#version 300 es
		in vec2 at; out vec2 _uv;
		void main() { _uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }`;
	// Besides what the specification gives a shader, ours may use the pictures, which have mipmaps.
	const fragment = `#version 300 es
		precision highp float;
		in vec2 _uv; out vec4 _color;
		uniform sampler2D from, to;
		uniform float progress, ratio;
		vec4 getFromColor(vec2 uv) { return textureLod(from, uv, 0.0); }
		vec4 getToColor(vec2 uv) { return textureLod(to, uv, 0.0); }
		${glsl}
		void main() { _color = transition(_uv); }`;
	for (const [type, source] of /** @type {const} */ ([
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment]
	])) {
		const part = /** @type {WebGLShader} */ (gl.createShader(type));
		gl.shaderSource(part, source);
		gl.compileShader(part);
		if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) {
			throw new Error(gl.getShaderInfoLog(part) || 'the shader does not compile');
		}
		gl.attachShader(program, part);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(gl.getProgramInfoLog(program) || 'the shader does not link');
	}
	gl.useProgram(program);

	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const at = gl.getAttribLocation(program, 'at');
	gl.enableVertexAttribArray(at);
	gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	for (const [i, picture] of [from, to].entries()) {
		gl.activeTexture(gl.TEXTURE0 + i);
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
	}

	const where = (/** @type {string} */ name) => gl.getUniformLocation(program, name);
	gl.uniform1i(where('from'), 0);
	gl.uniform1i(where('to'), 1);
	gl.uniform1f(where('ratio'), canvas.width / canvas.height);
	const settings = /** @type {Record<string, number | boolean | readonly number[]>} */ (given);
	for (const [name, { type, default: usual }] of Object.entries(params)) {
		if (!(type in TOLD_AS)) throw new Error(`${name} is a ${type}, which can't be set`);
		const value = settings[name] ?? usual;
		if (value === undefined) continue;
		const as = TOLD_AS[/** @type {Type} */ (type)];
		gl[`uniform${as}v`](where(name), [value].flat().map(Number));
	}
	const progress = where('progress');
	gl.viewport(0, 0, canvas.width, canvas.height);

	return {
		/** @param {number} t From 0, the first picture, to 1, the second. */
		draw(t) {
			gl.uniform1f(progress, t);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		/** Frees what it holds at once: a browser allows only so many WebGL canvases. */
		end() {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
