export default PageTransitions;
type PageTransitions = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const PageTransitions: import("svelte").Component<import("./props.js").Props, {}, "">;
