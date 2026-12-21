export declare const EXCLUDED: readonly string[]
export declare const SHARDS: Readonly<Record<string, readonly string[]>>
export declare const mutatePatterns: (shard: string) => string[]
export declare const sourceFiles: (root: string) => string[]
export declare const problems: (files: readonly string[], shards?: Readonly<Record<string, readonly string[]>>) => string[]
