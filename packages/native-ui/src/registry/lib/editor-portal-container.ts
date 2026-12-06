import { createContext, use } from 'react';

/**
 * The element a native editor's DOM content mounts its popups in: a container inside the content's root, which
 * carries the root's `style-<style>` and theme, so the content's sheet, scoped to that root, draws them.
 * `null` while the container mounts; `undefined` outside the content, where Base UI mounts a popup in `body`.
 */
const EditorPortalContainerContext = createContext<HTMLElement | null | undefined>(undefined);

/**
 * The element a popup of the web closure mounts in, for a Base UI `Portal`'s `container`. Build-registry writes
 * the call on every `Portal` of the emitted closure. It reads with `use`, so a `Portal` drawn under a condition may
 * call it.
 */
function usePortalContainer(): HTMLElement | null | undefined {
  return use(EditorPortalContainerContext);
}

export { EditorPortalContainerContext, usePortalContainer };
