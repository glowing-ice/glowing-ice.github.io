export { default as GlowingIce } from "./GlowingIce.svelte";
export type Rule = import("./rules.js").Rule;
export type Passage = import("./rules.js").Passage;
export type TransitionSpec = import("./rules.js").TransitionSpec;
export type Direction = import("./rules.js").Direction;
export type Check = import("./rules.js").Check;
export { checkRule, matchRule, passageOf, within } from "./rules.js";
