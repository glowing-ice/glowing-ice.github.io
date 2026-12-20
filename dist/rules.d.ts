/**
 * @typedef {import('$app/navigation').NavigationType} NavigationType
 * @typedef {import('$app/navigation').NavigationTarget} NavigationTarget
 * @typedef {'forward' | 'back'} Direction
 */
/**
 * The route ids of the app Glowing Ice is in, from the types SvelteKit generates for it.
 * @typedef {import('$app/types').RouteId} RouteId
 */
/**
 * The route ids of its layouts, which a `scope` is one of.
 * @typedef {import('$app/types').LayoutParamsId} LayoutId
 */
/**
 * The event a rule's hooks get, as Svelte sends it: `currentTarget` is the page's
 * `.glowing-ice-stage` when it comes in, and the `.glowing-ice-page` around that when it goes out.
 * @typedef {CustomEvent<null> & { currentTarget: EventTarget & HTMLElement }} StageEvent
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
 * A rule, for an app with these route ids.
 * @template {string} Id
 * @typedef {object} RuleFor
 * @property {NavigationType | readonly NavigationType[]} [withType] Navigation types it is for.
 * @property {Direction} [direction] 'forward' or 'back'.
 * @property {Id | readonly Id[]} [fromRouteId] Route ids it leaves, as in `page.route.id`.
 * @property {Id | readonly Id[]} [toRouteId] Route ids it reaches.
 * @property {(passage: Passage) => boolean} [when] Any other test: params, URLs, the time of day.
 * @property {TransitionSpec} [transition] Plays both ways: the new page in, the old page out.
 * @property {TransitionSpec} [intro] The new page's way in (overrides `transition`).
 * @property {TransitionSpec} [outro] The old page's way out (overrides `transition`).
 * @property {(event: StageEvent) => void} [onintrostart] Called as the new page starts coming in.
 * @property {(event: StageEvent) => void} [onintroend]
 * @property {(event: StageEvent) => void} [onoutrostart] Called as the old page starts going out.
 * @property {(event: StageEvent) => void} [onoutroend]
 */
/**
 * A rule for this app's routes. (Not a default for RuleFor's `Id`: the package's types would spell
 * that out as this site's routes. See props.d.ts.)
 * @typedef {RuleFor<RouteId>} Rule
 */
/**
 * A rule for any app's routes, as in a package or a test.
 * @typedef {RuleFor<string>} AnyRule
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
 * @template {AnyRule} R
 * @param {readonly R[]} rules
 * @param {Passage} passage
 * @returns {R | undefined}
 */
export function matchRule<R extends AnyRule>(rules: readonly R[], passage: Passage): R | undefined;
/**
 * Each condition the rule sets, checked against the passage, in order. A rule matches when
 * every one holds (a rule with none matches anything).
 * @param {AnyRule} rule
 * @param {Passage} passage
 * @returns {Check[]}
 */
export function checkRule(rule: AnyRule, passage: Passage): Check[];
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
 * The route ids of the app Glowing Ice is in, from the types SvelteKit generates for it.
 */
export type RouteId = import("$app/types").RouteId;
/**
 * The route ids of its layouts, which a `scope` is one of.
 */
export type LayoutId = import("$app/types").LayoutParamsId;
/**
 * The event a rule's hooks get, as Svelte sends it: `currentTarget` is the page's
 * `.glowing-ice-stage` when it comes in, and the `.glowing-ice-page` around that when it goes out.
 */
export type StageEvent = CustomEvent<null> & {
    currentTarget: EventTarget & HTMLElement;
};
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
/**
 * A rule, for an app with these route ids.
 */
export type RuleFor<Id extends string> = {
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
    fromRouteId?: Id | readonly Id[] | undefined;
    /**
     * Route ids it reaches.
     */
    toRouteId?: Id | readonly Id[] | undefined;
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
    onintrostart?: ((event: StageEvent) => void) | undefined;
    onintroend?: ((event: StageEvent) => void) | undefined;
    /**
     * Called as the old page starts going out.
     */
    onoutrostart?: ((event: StageEvent) => void) | undefined;
    onoutroend?: ((event: StageEvent) => void) | undefined;
};
/**
 * A rule for this app's routes. (Not a default for RuleFor's `Id`: the package's types would spell
 * that out as this site's routes. See props.d.ts.)
 */
export type Rule = RuleFor<RouteId>;
/**
 * A rule for any app's routes, as in a package or a test.
 */
export type AnyRule = RuleFor<string>;
/**
 * One of a rule's conditions, checked: `holds` is null when an earlier one failed first, so
 * it was never asked.
 */
export type Check = {
    field: "withType" | "direction" | "fromRouteId" | "toRouteId" | "when";
    holds: boolean | null;
};
