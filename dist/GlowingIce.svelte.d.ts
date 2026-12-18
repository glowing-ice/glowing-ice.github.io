export default GlowingIce;
type GlowingIce = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<{
        children: Snippet<[]>;
        rules?: readonly Rule[] | undefined;
        scope?: string | undefined;
        scroll?: boolean | undefined;
        debug?: boolean | undefined;
    }>): void;
};
declare const GlowingIce: import("svelte").Component<{
    children: import("svelte").Snippet;
    rules?: readonly import("./rules.js").Rule[];
    scope?: string;
    scroll?: boolean;
    debug?: boolean;
}, {}, "">;
