export default GlowingIce;
type GlowingIce = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const GlowingIce: import("svelte").Component<{
    /**
     * The layout's children.
     */
    children: import("svelte").Snippet;
    /**
     * The rules, in order: the first that matches a navigation plays. Without any, pages swap at once.
     */
    rules?: readonly import("./rules.js").Rule[] | undefined;
    /**
     * For an instance in a deeper layout: that layout's route id, such as '/(app)/docs'.
     */
    scope?: string | undefined;
    /**
     * Each page scrolls on its own stage, and back and forward return to where it was.
     */
    scroll?: boolean | undefined;
    /**
     * Logs each navigation, its route ids and the rule it matched.
     */
    debug?: boolean | undefined;
}, {}, "">;
type Props = {
    /**
     * The layout's children.
     */
    children: import("svelte").Snippet;
    /**
     * The rules, in order: the first that matches a navigation plays. Without any, pages swap at once.
     */
    rules?: readonly import("./rules.js").Rule[] | undefined;
    /**
     * For an instance in a deeper layout: that layout's route id, such as '/(app)/docs'.
     */
    scope?: string | undefined;
    /**
     * Each page scrolls on its own stage, and back and forward return to where it was.
     */
    scroll?: boolean | undefined;
    /**
     * Logs each navigation, its route ids and the rule it matched.
     */
    debug?: boolean | undefined;
};
