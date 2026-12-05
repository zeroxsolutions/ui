'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { ChromeRequest, EditorChrome } from './protocol';

/** Who draws an editor's chrome, and how a part of its content asks a host for a panel. */
interface ChromeHost {
  chrome: EditorChrome;
  /** Asks the host to open or close a panel; undefined where the editor draws its own chrome or no host listens. */
  request?(request: ChromeRequest): void;
}

/** Outside every editor, as a node view drawn on its own is, the chrome is the web's and no host listens. */
const ChromeHostContext = createContext<ChromeHost>({ chrome: 'web' });

interface ChromeHostProviderProps extends ChromeHost {
  children?: ReactNode;
}

/**
 * Hands the parts drawn inside an editor, its node views among them, who draws its chrome and the host's
 * `request`. React context crosses `createPortal`, so a node view Tiptap draws into the document still reads it.
 */
function ChromeHostProvider({ chrome, request, children }: ChromeHostProviderProps): ReactNode {
  const value = useMemo(() => ({ chrome, request }), [chrome, request]);
  return <ChromeHostContext.Provider value={value}>{children}</ChromeHostContext.Provider>;
}

/** The chrome of the editor around the caller, and its host's `request`. */
function useChromeHost(): ChromeHost {
  return useContext(ChromeHostContext);
}

export { ChromeHostProvider, useChromeHost };
export type { ChromeHost };
