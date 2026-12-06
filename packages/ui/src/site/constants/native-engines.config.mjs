// @ts-check

/**
 * `NATIVE_ENGINES` from `native-engines.ts`, in a form `tools/review-server.mjs` can import: it runs
 * before anything compiles TypeScript. `native-engines.spec.ts` fails when the two differ.
 *
 * Not named `native-engines.mjs`: Vite resolves an extensionless `constants/native-engines` import to an `.mjs`
 * beside the `.ts` before the `.ts` itself.
 */
export const NATIVE_ENGINES = /** @type {const} */ (['nativewind', 'uniwind']);
