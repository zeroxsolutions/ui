import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const EDITOR = resolve(import.meta.dirname, '..');
const REGISTRY = resolve(import.meta.dirname, '../../../..');
const EDITOR_CORE = resolve(import.meta.dirname, '../../../../../../editor-core/src');
/** editor-core's package name, which its specifiers open with and its own source sits under. */
const EDITOR_CORE_PACKAGE = /^@zeroxsolutions\/editor-core\//;

/** The modules a native file outside a DOM component imports from the web editor. */
const NATIVE_IMPORTS = [
  'document/features/image/image-words.ts',
  'document/features/link/link-href.ts',
  'document/features/presets/editor-presets-panel-messages.ts',
  'document/features/section/section-defaults.ts',
  'document/uploads/upload.ts',
  'document/layout/layout-words.ts',
  'native/protocol.ts',
  'native/toolbar-words.ts',
  'profiles/email/email-link-problems.ts',
  'profiles/messages.ts',
];

/** Packages React Native cannot load outside a DOM component. */
const DOM_ONLY = /^(?:react-dom|@tiptap\/|prosemirror-)/;

/** Every specifier a module imports or re-exports, type-only ones included: A3 type checks the emitted tree. */
function specifiersOf(file: string): string[] {
  const source = readFileSync(file, 'utf8');
  const found = source.matchAll(/(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]|import\s*\(?\s*['"]([^'"]+)['"]/g);
  return [...found].map((match) => match[1] ?? match[2]);
}

/** The file a workspace specifier names, or null for a package's. */
function fileOf(from: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith('.')) base = resolve(dirname(from), specifier);
  else if (specifier.startsWith('@/registry/')) base = resolve(REGISTRY, specifier.slice('@/registry/'.length));
  else if (EDITOR_CORE_PACKAGE.test(specifier)) base = resolve(EDITOR_CORE, specifier.replace(EDITOR_CORE_PACKAGE, ''));
  else return null;
  const bare = base.replace(/\.js$/, '');
  const candidates = [base, `${bare}.ts`, `${bare}.tsx`, `${bare}/index.ts`, `${bare}/index.tsx`];
  const file = candidates.find((candidate) => /\.tsx?$/.test(candidate) && existsSync(candidate));
  if (!file) throw new Error(`${from} imports ${specifier}, which names no source file`);
  return file;
}

describe("the web editor's modules a native file imports", () => {
  it('no closure module a non-DOM native file imports reaches react-dom, @tiptap or a .tsx', () => {
    const seen = new Set<string>();
    const offenders: string[] = [];
    const walk = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const specifier of specifiersOf(file)) {
        const next = fileOf(file, specifier);
        const where = `${relative(REGISTRY, file)} -> ${specifier}`;
        if (next === null) {
          if (DOM_ONLY.test(specifier)) offenders.push(where);
        } else if (next.endsWith('.tsx')) {
          offenders.push(where);
        } else {
          walk(next);
        }
      }
    };
    for (const entry of NATIVE_IMPORTS) walk(resolve(EDITOR, entry));

    expect(offenders).toEqual([]);
    // Each entry is walked, and the walk follows the editor-core modules they import.
    expect([...seen].filter((file) => NATIVE_IMPORTS.some((entry) => file.endsWith(entry)))).toHaveLength(
      NATIVE_IMPORTS.length,
    );
    expect([...seen].some((file) => file.startsWith(EDITOR_CORE))).toBe(true);
  });
});
