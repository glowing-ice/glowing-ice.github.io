/**
 * @typedef {import('$app/navigation').NavigationType} NavigationType
 * @typedef {import('$app/navigation').NavigationTarget} NavigationTarget
 * @typedef {'forward' | 'back'} Direction
 */
/**
 * What a rule is matched against: the navigation, with its direction worked out.
 * @typedef {object} Passage
 * @property {NavigationType} type How it started: 'link', 'goto', 'popstate' (back or forward), 'form'.
 * @property {Direction} direction 'back' for a browser back (a popstate with a negative delta), else 'forward'.
 * @property {number} [delta] For a popstate, how many history entries it moved (-1 is one back).
 * @property {NavigationTarget | null} from Where it leaves: `url`, `params` and `route.id`.
 * @property {NavigationTarget | null} to Where it arrives.
 */
/**
 * A Svelte transition (fade, fly, scale, blur, slide, or your own) and its parameters.
 * @typedef {object} TransitionSpec
 * @property {(node: HTMLElement, params: any, options: { direction: 'in' | 'out' | 'both' }) => any} function
 * @property {Record<string, any>} [params]
 */
/**
 * @typedef {object} Rule
 * @property {NavigationType | readonly NavigationType[]} [withType] Navigation types it is for.
 * @property {Direction} [direction] 'forward' or 'back'.
 * @property {string | readonly string[]} [fromRouteId] Route ids it leaves, as in `page.route.id`.
 * @property {string | readonly string[]} [toRouteId] Route ids it reaches.
 * @property {(passage: Passage) => boolean} [when] Any other test: params, URLs, the time of day.
 * @property {TransitionSpec} [transition] Plays both ways: the new page in, the old page out.
 * @property {TransitionSpec} [intro] The new page's way in (overrides `transition`).
 * @property {TransitionSpec} [outro] The old page's way out (overrides `transition`).
 * @property {(event: Event) => void} [onintrostart] Called as the new page starts coming in.
 * @property {(event: Event) => void} [onintroend]
 * @property {(event: Event) => void} [onoutrostart] Called as the old page starts going out.
 * @property {(event: Event) => void} [onoutroend]
 */
/**
 * The passage for a SvelteKit navigation (as given to `onNavigate`).
 * @param {{ type: NavigationType, delta?: number | null, from: NavigationTarget | null, to: NavigationTarget | null }} navigation
 * @returns {Passage}
 */
export function passageOf({ type, delta, from, to }: {
    type: NavigationType;
    delta?: number | null;
    from: NavigationTarget | null;
    to: NavigationTarget | null;
}): Passage;
/**
 * The first rule that matches the passage, if any.
 * @template {Rule} R
 * @param {readonly R[]} rules
 * @param {Passage} passage
 * @returns {R | undefined}
 */
export function matchRule<R extends Rule>(rules: readonly R[], passage: Passage): R | undefined;
/**
 * Each condition the rule sets, checked against the passage, in order. A rule matches when
 * every one holds (a rule with none matches anything).
 * @param {Rule} rule
 * @param {Passage} passage
 * @returns {Check[]}
 */
export function checkRule(rule: Rule, passage: Passage): Check[];
/**
 * Whether a route id lies inside a scope: the scope's own route, or any route beneath it.
 * @param {string | null | undefined} routeId
 * @param {string} scope A layout's route id, such as '/(app)/docs'.
 */
export function within(routeId: string | null | undefined, scope: string): boolean;
export type NavigationType = import("$app/navigation").NavigationType;
export type NavigationTarget = import("$app/navigation").NavigationTarget;
export type Direction = "forward" | "back";
/**
 * What a rule is matched against: the navigation, with its direction worked out.
 */
export type Passage = {
    /**
     * How it started: 'link', 'goto', 'popstate' (back or forward), 'form'.
     */
    type: NavigationType;
    /**
     * 'back' for a browser back (a popstate with a negative delta), else 'forward'.
     */
    direction: Direction;
    /**
     * For a popstate, how many history entries it moved (-1 is one back).
     */
    delta?: number | undefined;
    /**
     * Where it leaves: `url`, `params` and `route.id`.
     */
    from: NavigationTarget | null;
    /**
     * Where it arrives.
     */
    to: NavigationTarget | null;
};
/**
 * A Svelte transition (fade, fly, scale, blur, slide, or your own) and its parameters.
 */
export type TransitionSpec = {
    function: (node: HTMLElement, params: any, options: {
        direction: "in" | "out" | "both";
    }) => any;
    params?: Record<string, any> | undefined;
};
export type Rule = {
    /**
     * Navigation types it is for.
     */
    withType?: import("$app/navigation").NavigationType | readonly import("$app/navigation").NavigationType[] | undefined;
    /**
     * 'forward' or 'back'.
     */
    direction?: Direction | undefined;
    /**
     * Route ids it leaves, as in `page.route.id`.
     */
    fromRouteId?: string | readonly string[] | undefined;
    /**
     * Route ids it reaches.
     */
    toRouteId?: string | readonly string[] | undefined;
    /**
     * Any other test: params, URLs, the time of day.
     */
    when?: ((passage: Passage) => boolean) | undefined;
    /**
     * Plays both ways: the new page in, the old page out.
     */
    transition?: TransitionSpec | undefined;
    /**
     * The new page's way in (overrides `transition`).
     */
    intro?: TransitionSpec | undefined;
    /**
     * The old page's way out (overrides `transition`).
     */
    outro?: TransitionSpec | undefined;
    /**
     * Called as the new page starts coming in.
     */
    onintrostart?: ((event: Event) => void) | undefined;
    onintroend?: ((event: Event) => void) | undefined;
    /**
     * Called as the old page starts going out.
     */
    onoutrostart?: ((event: Event) => void) | undefined;
    onoutroend?: ((event: Event) => void) | undefined;
};
/**
 * One of a rule's conditions, checked: `holds` is null when an earlier one failed first, so
 * it was never asked.
 */
export type Check = {
    field: "withType" | "direction" | "fromRouteId" | "toRouteId" | "when";
    holds: boolean | null;
};
