'use client';

import { createContext, createElement, useContext, type ReactNode } from 'react';

/** What a part reads with no root above it: a symbol of its own, so no value a root hands down equals it. */
const OUTSIDE = Symbol('outside the family root');

/**
 * The context a family's root hands its parts. `Provider` takes the root's value; `useFamily(part)` returns it to a
 * part drawn inside the root.
 * @param root - the root's component name, which the error names
 * @throws {Error} from `useFamily`, `` `${part} must be inside ${root}` ``, for a part drawn outside its root
 * @example
 * const [EditorMenuProvider, useEditorMenu] = createFamilyContext<EditorMenuState>('EditorMenu');
 * const menu = useEditorMenu('EditorMenuItem');
 */
function createFamilyContext<T>(
  root: string,
): [Provider: (props: { value: T; children: ReactNode }) => ReactNode, useFamily: (part: string) => T] {
  const Context = createContext<T | typeof OUTSIDE>(OUTSIDE);
  function Provider({ value, children }: { value: T; children: ReactNode }): ReactNode {
    return createElement(Context, { value }, children);
  }
  function useFamily(part: string): T {
    const value = useContext(Context);
    if (value === OUTSIDE) throw new Error(`${part} must be inside ${root}`);
    return value;
  }
  return [Provider, useFamily];
}

export { createFamilyContext };
