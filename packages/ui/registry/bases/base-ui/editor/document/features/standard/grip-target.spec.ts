import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const UI_ROOT = resolve(import.meta.dirname, '../../../../../../..');
const EXTENSION = 'tiptap-extension-global-drag-handle';
const extensionEntry = require.resolve(EXTENSION);
const extensionSource = readFileSync(extensionEntry, 'utf8');
const commandsSource = readFileSync(
  resolve(UI_ROOT, '../editor-core/src/document/core/command/built-in-commands.ts'),
  'utf8',
);
const editorSource = readFileSync(resolve(import.meta.dirname, '../../react/document-editor.tsx'), 'utf8');

/**
 * The version `pnpm-workspace.yaml` pins `name` at in the catalog a manifest's `specifier` names: the default
 * catalog for `catalog:`, the named one for `catalog:<name>`.
 */
function catalogPin(name: string, specifier: string): string | undefined {
  const workspace = readFileSync(resolve(UI_ROOT, '../../pnpm-workspace.yaml'), 'utf8');
  const named = specifier.slice('catalog:'.length);
  const entries =
    named === ''
      ? /^catalog:\n((?: {2}.*\n)+)/m.exec(workspace)?.[1]
      : new RegExp(`^ {2}${named}:\\n((?: {4}.*\\n)+)`, 'm').exec(workspace)?.[1];
  return entries === undefined ? undefined : new RegExp(`^ +"${name}": "([^"]+)"$`, 'm').exec(entries)?.[1];
}

const quoted = (list: string) => [...list.matchAll(/'([^']+)'/g)].map(([, value]) => value);

describe('the grip menu and the drag handle extension it follows', () => {
  it('looks for the same elements the extension puts its handle beside', () => {
    const extension = extensionSource.match(/const selectors = \[([\s\S]*?)\.\.\.options\.customNodes/)?.[1];
    const menu = commandsSource.match(/const DRAG_HANDLE_TARGETS = '([^']+)'/)?.[1];
    expect(extension).toBeDefined();
    expect(menu).toBeDefined();
    expect(menu!.split(', ')).toEqual(quoted(extension!));
  });

  it('reaches as far right of the pointer as the extension does, reading its width under its name', () => {
    const offsets = [...extensionSource.matchAll(/clientX \+ (\d+) \+ options\.dragHandleWidth/g)].map(([, n]) =>
      Number(n),
    );
    const offset = Number(commandsSource.match(/const DRAG_HANDLE_OFFSET_PX = (\d+);/)?.[1]);
    const width = Number(commandsSource.match(/const DRAG_HANDLE_DEFAULT_WIDTH_PX = (\d+);/)?.[1]);
    expect(offsets.length).toBeGreaterThan(0);
    for (const found of offsets) expect(found).toBe(offset);
    expect(extensionSource).toMatch(new RegExp(`dragHandleWidth: ${width},`));
    expect(extensionSource).toContain("name: 'globalDragHandle'");
    expect(commandsSource).toContain("extension.name === 'globalDragHandle'");
  });

  it('places the grip for a tap as far left of the finger as the extension looks right of the pointer', () => {
    const offsets = [...extensionSource.matchAll(/clientX \+ (\d+) \+ options\.dragHandleWidth/g)].map(([, n]) =>
      Number(n),
    );
    const lookAhead = Number(editorSource.match(/const GRIP_LOOK_AHEAD_PX = (\d+);/)?.[1]);
    expect(offsets.length).toBeGreaterThan(0);
    for (const found of offsets) expect(lookAhead).toBe(found);
  });

  it('is installed at the version the package and the registry item pin', () => {
    const installed = JSON.parse(readFileSync(resolve(dirname(extensionEntry), '../package.json'), 'utf8')).version;
    const manifest = JSON.parse(readFileSync(resolve(UI_ROOT, 'package.json'), 'utf8'));
    const registry = JSON.parse(readFileSync(resolve(UI_ROOT, 'registry.json'), 'utf8'));
    const item = registry.items.find((candidate: { name: string }) => candidate.name === 'document-editor');
    const specifier: string = manifest.dependencies[EXTENSION];
    expect(specifier).toMatch(/^catalog:/);
    expect(catalogPin(EXTENSION, specifier)).toBe(installed);
    expect(item.dependencies).toContain(`${EXTENSION}@${installed}`);
  });
});
