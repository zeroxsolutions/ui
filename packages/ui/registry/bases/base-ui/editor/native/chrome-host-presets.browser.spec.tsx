import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import type { DocJSON, EditorFeature, IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { button } from '../document/features/button/index';
import { callout } from '../document/features/callout/index';
import { columns } from '../document/features/columns/index';
import {
  documentPresets,
  EditorPresetsPanel,
  EditorPresetsPanelList,
  EditorPresetsPanelSearch,
  presetsFeature,
} from '../document/features/presets/index';
import { standardKit } from '../document/features/standard/index';
import { toggleHeading } from '../document/features/toggle-heading/index';
import { DocumentEditor } from '../document/react/document-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';

const line = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] });

/**
 * The library's document presets in an editor without the card, so Cards in columns fits nowhere, whose FAQ fits
 * only at the top of the document.
 */
function presetFeatures(): EditorFeature[] {
  return [
    standardKit(),
    columns(),
    toggleHeading(),
    callout(),
    button(),
    presetsFeature(documentPresets(), { fits: (preset, _editor, at) => preset.id !== 'faq' || at === 0 }),
  ];
}

interface BridgedPresets {
  editor: IEditor;
  bridge: ContentBridge;
  /** Runs the frames the bridge asked for, then answers the snapshot it last sent. */
  snapshot(): ContentSnapshot;
}

/** Mounts a Document Editor whose chrome a host draws, on `content`, with a bridge whose frames the spec runs. */
async function mountPresets(content: NodeJSON[] = [line('One'), line('Two')]): Promise<BridgedPresets> {
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  await render(
    <div className="style-nova p-12">
      <DocumentEditor
        chrome="host"
        features={presetFeatures()}
        content={{ type: 'doc', content }}
        onReady={(editor) => (ready = editor)}
        onChromeSource={(given) => (handed = given)}
        onChromeRequest={() => undefined}
      />
    </div>,
  );
  const [editor, source] = await vi.waitFor(() => {
    if (!ready || !handed) throw new Error('the editor is not ready');
    return [ready, handed] as const;
  });
  const held: (() => void)[] = [];
  const emitted: ContentSnapshot[] = [];
  const bridge = createContentBridge(editor, {
    source,
    emit: (snapshot) => emitted.push(snapshot),
    frame: (callback) => held.push(callback),
  });
  return {
    editor,
    bridge,
    snapshot: () => {
      for (const callback of held.splice(0)) callback();
      const last = emitted.at(-1);
      if (last === undefined) throw new Error('the bridge sent no snapshot');
      return last;
    },
  };
}

/** Puts the caret at the end of the line holding `text`. */
async function caretAfter(bridged: BridgedPresets, text: string): Promise<void> {
  await userEvent.click(page.getByRole('textbox').getByText(text));
  await userEvent.keyboard('{End}');
  await vi.waitFor(() => expect(bridged.editor.isFocused()).toBe(true));
}

/** The types of the document's top-level blocks, in order. */
const blockTypesOf = (doc: DocJSON): string[] => (doc.content ?? []).map(({ type }) => type);

describe('the presets a host draws', () => {
  it('reports each preset with whether it fits at the caret', async () => {
    const bridged = await mountPresets();
    await caretAfter(bridged, 'Two');

    bridged.bridge.run({ name: 'setPresetQuery', args: { query: '' } });
    const { presets } = bridged.snapshot();

    const { editor } = bridged;
    const listed = documentPresets().filter(({ id }) => editor.can('insertPreset', { id, at: 0 }));
    expect(presets).toEqual(
      listed.map(({ id, label, description, keywords }) => ({
        id,
        label,
        description,
        keywords,
        can: editor.can('insertPreset', { id, level: 'top' }),
      })),
    );
    expect(presets.map(({ id, can }) => [id, can])).toEqual([
      ['two-columns', true],
      ['faq', false],
      ['callout-button', true],
    ]);
  });

  it("filters presets by the query with the web's own search", async () => {
    const presets: BlockPreset[] = documentPresets();
    let webEditor: IEditor | null = null;
    const web = await render(
      <div className="style-nova p-12">
        <DocumentEditor features={presetFeatures()} onReady={(editor) => (webEditor = editor)} />
      </div>,
    );
    const editor = await vi.waitFor(() => {
      if (!webEditor) throw new Error('the editor is not ready');
      return webEditor;
    });
    const panel = await render(
      <EditorPresetsPanel editor={editor} presets={presets}>
        <EditorPresetsPanelSearch />
        <EditorPresetsPanelList />
      </EditorPresetsPanel>,
    );
    // Only keywords hold it: "action" for the callout, "questions" for the FAQ.
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search presets' }), 'TI');
    const options = page.getByRole('listbox', { name: 'Presets' }).getByRole('option');
    await expect.poll(() => options.elements().length).toBe(2);
    const shown = options
      .elements()
      .map((option) => presets.find(({ label }) => option.textContent?.startsWith(label))?.id);
    await panel.unmount();
    await web.unmount();

    const bridged = await mountPresets();
    bridged.bridge.run({ name: 'setPresetQuery', args: { query: 'TI' } });

    expect(bridged.snapshot().presets.map(({ id }) => id)).toEqual(shown);
    // The web's panel offers its search by every preset it is given, which the search does not narrow.
    expect(bridged.snapshot().presetCount).toBe(presets.length);
  });

  it('reads no preset while the presets panel is closed', async () => {
    const bridged = await mountPresets();
    await caretAfter(bridged, 'One');
    const can = vi.spyOn(bridged.editor, 'can');

    const closed = bridged.snapshot();
    expect(closed.presets).toEqual([]);
    expect(can.mock.calls.filter(([name]) => name === 'insertPreset')).toEqual([]);

    expect(bridged.bridge.run({ name: 'setPresetQuery', args: { query: '' } })).toBe(true);
    expect(bridged.snapshot().presets).not.toEqual([]);
    expect(bridged.bridge.run({ name: 'setPresetQuery', args: { query: null } })).toBe(true);
    can.mockClear();

    expect(bridged.snapshot().presets).toEqual([]);
    expect(can.mock.calls.filter(([name]) => name === 'insertPreset')).toEqual([]);
  });

  it('offers the presets key in the toolbar of an editor that holds presets', async () => {
    const bridged = await mountPresets();

    expect(bridged.snapshot().toolbarItems.find(({ id }) => id === 'presets')).toEqual({
      id: 'presets',
      label: 'Presets',
      keywords: [],
      can: true,
    });
  });

  it("inserts a preset after the caret's top-level block", async () => {
    const bridged = await mountPresets();
    await caretAfter(bridged, 'One');

    bridged.bridge.run({ name: 'insertPreset', args: { id: 'callout-button', level: 'top' } });

    expect(blockTypesOf(bridged.snapshot().doc)).toEqual(['paragraph', 'callout', 'paragraph']);
  });

  it.each([
    ['no arguments', undefined],
    ['an id with no level', { id: 'callout-button' }],
    ['a level other than the top', { id: 'callout-button', level: 'block' }],
    ['a position beside the level', { id: 'callout-button', level: 'top', at: 0 }],
    ['an id that is no string', { id: 7, level: 'top' }],
    ['a bare id', 'callout-button'],
  ])('refuses to insert a preset given %s', async (_, args) => {
    const bridged = await mountPresets();
    await caretAfter(bridged, 'One');

    expect(bridged.bridge.run({ name: 'insertPreset', args })).toBe(false);
    expect(blockTypesOf(bridged.snapshot().doc)).toEqual(['paragraph', 'paragraph']);
  });

  it.each([
    ['no arguments', undefined],
    ['a query that is no string', { query: 1 }],
    ['a query beside another field', { query: '', at: 1 }],
  ])('refuses to set the preset query given %s', async (_, args) => {
    const bridged = await mountPresets();

    expect(bridged.bridge.run({ name: 'setPresetQuery', args })).toBe(false);
    expect(bridged.snapshot().presets).toEqual([]);
  });
});
