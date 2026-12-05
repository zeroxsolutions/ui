import { useSyncExternalStore } from 'react';

import { DEFAULT_DOCS_PLATFORM, DOCS_PLATFORMS } from '../constants/docs-platforms';
import { DEFAULT_NATIVE_ENGINE, NATIVE_ENGINES } from '../constants/native-engines';
import { DEFAULT_NATIVE_INSTALL_FORM, NATIVE_INSTALL_FORMS } from '../constants/native-install-forms';
import { DEFAULT_PREVIEW_PLATFORM, PREVIEW_PLATFORMS } from '../constants/preview-platforms';
import type { DocsPlatform } from '../types/docs-platform';
import type { NativeEngine } from '../types/native-engine';
import type { NativeInstallForm } from '../types/native-install-form';
import type { Platform, PlatformStyle } from '../types/platform';
import type { PreviewPlatform } from '../types/preview-platform';

// `storage` fires only in the other tabs, so a write here announces itself to this tab's readers too.
const CHANGED = 'zui:remembered-choice';

const DOCS_PLATFORM_KEY = 'zui:platform';

const ENGINE_KEY = 'zui:native-engine';

const INSTALL_FORM_KEY = 'zui:native-install-form';

const PREVIEW_PLATFORM_KEY = 'zui:native-preview-platform';

/** Where the style the reader last picked on `platform` is stored. */
export function styleKey(platform: Platform): string {
  return `zui:style:${platform}`;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

// What was chosen on this page where storage refused the write, such as in a sandboxed frame or with site data
// blocked: held until the page unloads, and read before storage, whose older value it stands in for.
const unstored = new Map<string, string>();

// Storage throws where the browser refuses it.
function read(key: string): string | null {
  const held = unstored.get(key);
  if (held !== undefined) return held;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    unstored.delete(key);
  } catch {
    unstored.set(key, value);
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The value stored under `key`, re-read when any tab writes it; `null` while the page renders on the server and hydrates. */
function useStored(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
}

/** The style the reader last picked on `platform`, as stored, unchecked; `null` where none is. `currentStyle` checks it. */
export function useRememberedStyle(platform: Platform): string | null {
  return useStored(styleKey(platform));
}

/** Remembers `style` as the reader's choice on `platform`, for every page that names none in its URL. */
export function rememberStyle<P extends Platform>(platform: P, style: PlatformStyle<P>): void {
  write(styleKey(platform), style);
}

/** The platform the reader last chose on a docs page's tabs, or the default; the default too while the page hydrates. */
export function useRememberedDocsPlatform(): DocsPlatform {
  const stored = useStored(DOCS_PLATFORM_KEY);
  return DOCS_PLATFORMS.find((platform) => platform === stored) ?? DEFAULT_DOCS_PLATFORM;
}

/** Remembers `platform` as the one every docs page opens its tabs on where its URL names none. */
export function rememberDocsPlatform(platform: DocsPlatform): void {
  write(DOCS_PLATFORM_KEY, platform);
}

/** The engine the reader last read a native page under, or the default engine; a page with no engine in its path uses it. */
export function useRememberedEngine(): NativeEngine {
  const stored = useStored(ENGINE_KEY);
  return NATIVE_ENGINES.find((engine) => engine === stored) ?? DEFAULT_NATIVE_ENGINE;
}

/** Remembers `engine` as the one the reader is reading native pages under. */
export function rememberEngine(engine: NativeEngine): void {
  write(ENGINE_KEY, engine);
}

/** The add command form the reader last chose, or the default; the default too while the page hydrates. */
export function useRememberedInstallForm(): NativeInstallForm {
  const stored = useStored(INSTALL_FORM_KEY);
  return NATIVE_INSTALL_FORMS.find((form) => form === stored) ?? DEFAULT_NATIVE_INSTALL_FORM;
}

/** Remembers `form` as the one every native add command on every page opens on. */
export function rememberInstallForm(form: NativeInstallForm): void {
  write(INSTALL_FORM_KEY, form);
}

/**
 * The platform the reader last picked for a native page's preview, or the default; the default too while
 * the page renders on the server and hydrates.
 */
export function useRememberedPreviewPlatform(): PreviewPlatform {
  const stored = useStored(PREVIEW_PLATFORM_KEY);
  return PREVIEW_PLATFORMS.find((platform) => platform === stored) ?? DEFAULT_PREVIEW_PLATFORM;
}

/** Remembers `platform` as the one every native page's preview shows. */
export function rememberPreviewPlatform(platform: PreviewPlatform): void {
  write(PREVIEW_PLATFORM_KEY, platform);
}
