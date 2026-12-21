/*
 * defineRules: a list of rules, checked as it is written.
 *
 * It does nothing to the list. Its types do the work, in TypeScript and in JavaScript an editor
 * checks: route ids are the app's own, a transition's `params` are the ones its function takes,
 * and `when` gets the params of the routes its rule names. A plain array can't be checked so,
 * because TypeScript reads `direction: 'back'` in one as any string.
 *
 * How the types work: TypeScript has to find out each rule's route ids and functions before it
 * can say what the rest of the rule should be. A `when` whose argument has no type of its own
 * hides its whole rule from that, so each such field is inferred apart from the others, as a
 * list of its own (defineRules' type parameters), by the rule's place in the list. They are
 * written as a function's type, not as `@template`, because TypeScript 6 takes a rule's own
 * fields for `any` when it reads them from there.
 */

/**
 * @typedef {import('$app/navigation').NavigationTarget} NavigationTarget
 * @typedef {import('./rules.js').Passage} Passage
 * @typedef {import('./rules.js').RouteId} RouteId
 * @typedef {import('./rules.js').Rule} Rule
 * @typedef {import('./rules.js').TransitionSpec} TransitionSpec
 */

/**
 * Lets TypeScript infer T from what is given, and checks nothing: once T is known it comes to
 * `unknown`, so an error names what was expected, not what was given.
 * @template T
 * @typedef {[T] extends [never] ? T : unknown} Seen
 */

/**
 * The type a list holds at a place, or `unknown` past its end.
 * @template List, Place
 * @typedef {Place extends keyof List ? List[Place] : unknown} Nth
 */

/**
 * A rule can carry fields of its own, so any name is allowed beside the ones checked.
 * @typedef {{ [own: string]: any }} Own
 */

/**
 * The params a transition function takes: none, if it takes only the node.
 * @template Play
 * @typedef {Play extends (node: any, ...rest: infer Rest) => any
 *   ? Rest extends [] ? Record<string, never> : NonNullable<Rest[0]>
 *   : any} ParamsOf
 */

/**
 * A transition whose `params` are its function's, and can be left out if all of them can.
 * @template Play
 * @typedef {{ function: TransitionSpec['function'] & Seen<Play> } & ({} extends ParamsOf<Play>
 *   ? { params?: ParamsOf<Play> }
 *   : { params: ParamsOf<Play> })} SpecFor
 */

/**
 * A transition for one of the two pages. One marked `bothPages` has to be the rule's `transition`.
 * @template Play
 * @typedef {SpecFor<Play> & (Play extends { bothPages: true }
 *   ? { function: "Both pages have to play it: make it the rule's `transition`" }
 *   : unknown)} HalfFor
 */

/**
 * Where a navigation leaves or arrives, when the rule names the route ids it may be.
 * @template Ids
 * @typedef {(Ids extends readonly (infer Id)[] ? Id : Ids) extends infer Id
 *   ? Id extends RouteId
 *     ? Omit<NavigationTarget, 'params' | 'route'> & {
 *         params: import('$app/types').RouteParams<Id>,
 *         route: { id: Id }
 *       }
 *     : never
 *   : never} TargetAt
 */

/**
 * The passage a rule's `when` gets. It is asked only once the rule's route ids have matched, so
 * an end the rule names is there, with that route's params.
 * @template From, To
 * @typedef {Omit<Passage, 'from' | 'to'> & {
 *   from: unknown extends From ? Passage['from'] : TargetAt<From>,
 *   to: unknown extends To ? Passage['to'] : TargetAt<To>
 * }} PassageFor
 */

/**
 * The list it was given, for PageTransitions' `rules`: each a Rule, with the fields of its own.
 * @template List
 * @typedef {{ [K in keyof List]: Rule & { [P in Exclude<keyof List[K], keyof Rule>]: List[K][P] } }} Defined
 */

/**
 * A list of rules, checked as you write it: route ids are your app's own, a transition's
 * `params` are the ones its function takes, and `when` gets the params of the routes the rule
 * names. Returns the list as it is.
 *
 * ```js
 * export default defineRules([
 * 	{ toRouteId: '/blog/[slug]', intro: { function: fly, params: { y: 24 } } },
 * 	{ transition: { function: fade } }
 * ]);
 * ```
 * @type {<const List, const From, const To, Transition, Intro, Outro>(rules: (Seen<List>
 *   & { [K in keyof From]: Own & Omit<Rule, 'when' | 'transition' | 'intro' | 'outro'> & { fromRouteId?: Seen<From[K]> } }
 *   & { [K in keyof To]: Own & { toRouteId?: Seen<To[K]> } }
 *   & { [K in keyof Transition]: Own & {
 *       transition?: SpecFor<Transition[K]>,
 *       when?: (passage: PassageFor<Nth<From, K>, Nth<To, K>>) => boolean
 *     } }
 *   & { [K in keyof Intro]: Own & { intro?: HalfFor<Intro[K]> } }
 *   & { [K in keyof Outro]: Own & { outro?: HalfFor<Outro[K]> } }
 * ) | readonly []) => Defined<List>}
 */
export const defineRules = (rules) => /** @type {any} */ (rules);
