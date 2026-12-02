import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { definePreset, type BlockPreset } from '@zeroxsolutions/editor-core/blocks/index';
import type { DocJSON, EditorFeature, IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../../../test/nova-style.css';
import '../../../styles.css';
import { DocumentEditor } from '../../react/document-editor';
import { columns } from '../columns/index';
import { standardKit } from '../standard/index';
import { presetsFeature, type PresetsFeatureOptions } from './presets-feature';
import {
  EditorPresetsPanel,
  EditorPresetsPanelHeader,
  EditorPresetsPanelList,
  EditorPresetsPanelSearch,
  type EditorPresetsPanelMessages,
} from './editor-presets-panel';

const text = (value: string): NodeJSON[] => [{ type: 'text', text: value }];
const line = (value: string): NodeJSON => ({ type: 'paragraph', content: text(value) });

const intro = definePreset({
  id: 'intro',
  label: 'Title and text',
  description: 'A heading over a line of text',
  keywords: ['opening'],
  content: [{ type: 'heading', attrs: { level: 2 }, content: text('Title') }, line('Body')],
});
// The standard kit holds no callout, so the panel never lists this one.
const note = definePreset({
  id: 'note',
  label: 'Note',
  content: [{ type: 'callout', attrs: { variant: 'info' }, content: [{ type: 'paragraph' }] }],
});
const divided = (at: number): BlockPreset =>
  definePreset({
    id: `divided-${at}`,
    label: `Divided ${at}`,
    content: [line(`Part ${at}`), { type: 'horizontalRule' }],
  });

const split = definePreset({
  id: 'split',
  label: 'Two columns',
  content: [
    {
      type: 'columns',
      content: [
        { type: 'column', content: [line('Left')] },
        { type: 'column', content: [line('Right')] },
      ],
    },
  ],
});

const twoLines: DocJSON = { type: 'doc', content: [line('First'), line('Second')] };

interface HostProps {
  presets: readonly BlockPreset[];
  editable?: boolean;
  messages?: Partial<EditorPresetsPanelMessages>;
  /** What the presets feature is given besides the presets. */
  options?: PresetsFeatureOptions;
  /** The parts the host places in the panel; given none, the panel draws its own. */
  parts?: ReactNode;
  onReady(editor: IEditor): void;
}

function Host({ presets, editable = true, messages, options, parts, onReady }: HostProps) {
  const [features] = useState((): EditorFeature[] => [standardKit(), columns(), presetsFeature(presets, options)]);
  const [editor, setEditor] = useState<IEditor | null>(null);
  return (
    <div className="style-nova flex flex-col gap-6 p-12">
      <div>
        <DocumentEditor
          features={features}
          content={twoLines}
          editable={editable}
          onReady={(ready) => {
            setEditor(ready);
            onReady(ready);
          }}
        />
      </div>
      {editor && (
        <EditorPresetsPanel editor={editor} presets={presets} messages={messages} className="w-72">
          {parts}
        </EditorPresetsPanel>
      )}
    </div>
  );
}

async function mount(props: Omit<HostProps, 'onReady'>): Promise<IEditor> {
  let mounted: IEditor | null = null;
  await render(<Host {...props} onReady={(editor) => (mounted = editor)} />);
  return vi.waitFor(() => {
    if (!mounted) throw new Error('the editor is not ready');
    return mounted;
  });
}

/** The line of the document reading `value`, once it is drawn. */
async function lineHolding(value: string): Promise<HTMLElement> {
  const line = page.getByText(value, { exact: true });
  await expect.element(line).toBeVisible();
  return line.element() as HTMLElement;
}

/** Presses Tab until `target` holds the focus, as a keyboard user reaching it does. */
async function tabTo(target: Element): Promise<void> {
  for (let press = 0; press < 10 && document.activeElement !== target; press += 1) await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(target);
}

const summary = (editor: IEditor) =>
  (editor.getJSON().content ?? []).map(
    (node) => `${node.type}:${(node.content ?? []).map((child) => child.text ?? '').join('')}`,
  );

const list = page.getByRole('listbox', { name: 'Presets' });
const rows = () => list.getByRole('option');

describe('EditorPresetsPanel', () => {
  it('lists the presets the editor can hold, each with its line', async () => {
    await mount({ presets: [intro, note] });

    await expect.element(page.getByRole('option', { name: /Title and text/ })).toBeVisible();
    await expect.element(page.getByText('A heading over a line of text')).toBeVisible();
    expect(rows().elements()).toHaveLength(1);
  });

  it('inserts the preset clicked after the block holding the caret', async () => {
    const editor = await mount({ presets: [intro] });
    await userEvent.click(await lineHolding('First'));

    await userEvent.click(page.getByRole('option', { name: /Title and text/ }));

    await vi.waitFor(() =>
      expect(summary(editor)).toEqual(['paragraph:First', 'heading:Title', 'paragraph:Body', 'paragraph:Second']),
    );
  });

  it('inserts each preset clicked at the top level, after the last one, though the last left the caret in a column', async () => {
    const editor = await mount({ presets: [split, intro] });
    await userEvent.click(await lineHolding('First'));

    await userEvent.click(page.getByRole('option', { name: /Two columns/ }));
    await vi.waitFor(() => expect(summary(editor)).toEqual(['paragraph:First', 'columns:', 'paragraph:Second']));
    await userEvent.click(page.getByRole('option', { name: /Title and text/ }));

    await vi.waitFor(() =>
      expect(summary(editor)).toEqual([
        'paragraph:First',
        'columns:',
        'heading:Title',
        'paragraph:Body',
        'paragraph:Second',
      ]),
    );
  });

  it('inserts the preset clicked at the end of the document while the editor has never had the caret', async () => {
    const editor = await mount({ presets: [intro] });

    await userEvent.click(page.getByRole('option', { name: /Title and text/ }));

    await vi.waitFor(() =>
      expect(summary(editor)).toEqual(['paragraph:First', 'paragraph:Second', 'heading:Title', 'paragraph:Body']),
    );
  });

  it('lists a preset the editor refuses after the caret block, refusing its click and saying why', async () => {
    const editor = await mount({ presets: [intro], options: { fits: (_preset, _editor, at) => at === 0 } });
    await userEvent.click(await lineHolding('First'));
    const row = page.getByRole('option', { name: /Title and text/ });

    await vi.waitFor(() => expect(row.element().getAttribute('aria-disabled')).toBe('true'));
    await expect.element(row).toHaveAccessibleDescription(/Does not fit/);
    // Playwright clicks no aria-disabled element unless forced; the click a person makes still reaches the row.
    await userEvent.click(row, { force: true });

    expect(summary(editor)).toEqual(['paragraph:First', 'paragraph:Second']);
  });

  it('inserts the preset dragged onto the editor where it is dropped', async () => {
    const editor = await mount({ presets: [intro] });

    await userEvent.dragAndDrop(page.getByRole('option', { name: /Title and text/ }), await lineHolding('Second'), {
      steps: 10,
      targetPosition: { x: 2, y: 4 },
    });

    await vi.waitFor(() =>
      expect(summary(editor)).toEqual(['paragraph:First', 'heading:Title', 'paragraph:Body', 'paragraph:Second']),
    );
  });

  it('offers a search over more than six presets, by label and by keyword', async () => {
    await mount({ presets: [intro, ...[1, 2, 3, 4, 5, 6].map(divided)] });
    const search = page.getByRole('searchbox', { name: 'Search presets' });
    await expect.element(search).toBeVisible();
    expect(rows().elements()).toHaveLength(7);

    await userEvent.fill(search, 'opening');
    await vi.waitFor(() => expect(rows().elements()).toHaveLength(1));
    await expect.element(page.getByRole('option', { name: /Title and text/ })).toBeVisible();

    await userEvent.fill(search, 'divided 3');
    await vi.waitFor(() =>
      expect(
        rows()
          .elements()
          .map((row) => row.textContent),
      ).toEqual(['Divided 3']),
    );
  });

  it('offers no search over six presets or fewer', async () => {
    await mount({ presets: [1, 2, 3, 4, 5, 6].map(divided) });

    await vi.waitFor(() => expect(rows().elements()).toHaveLength(6));
    expect(page.getByRole('searchbox').elements()).toHaveLength(0);
  });

  it('says so in the host words when no preset fits', async () => {
    await mount({ presets: [intro], editable: false, messages: { title: 'Blocks', empty: 'Nothing to add here' } });

    await expect.element(page.getByText('Nothing to add here')).toBeVisible();
    await expect.element(page.getByRole('region', { name: 'Blocks' })).toBeVisible();
    expect(page.getByRole('option', { name: /Title and text/ }).elements()).toHaveLength(0);
  });

  it('inserts the preset a keyboard user moves to with the arrow keys and picks with Enter or Space', async () => {
    const editor = await mount({ presets: [split, intro] });
    await userEvent.click(await lineHolding('First'));

    await tabTo(list.element());
    await userEvent.keyboard('{ArrowDown}');
    await expect
      .element(list)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', { name: /Title and text/ }).element().id);
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() =>
      expect(summary(editor)).toEqual(['paragraph:First', 'heading:Title', 'paragraph:Body', 'paragraph:Second']),
    );
    await tabTo(list.element());
    await userEvent.keyboard(' ');

    await vi.waitFor(() => expect(summary(editor)).toHaveLength(6));
  });

  it('reads the presets again as the pointer comes over it, after the editor stopped taking edits', async () => {
    const editor = await mount({ presets: [intro] });
    await expect.element(page.getByRole('option', { name: /Title and text/ })).toBeVisible();

    editor.setEditable(false);
    await userEvent.hover(page.getByRole('region', { name: 'Presets' }));

    await expect.element(page.getByText('No presets fit here')).toBeVisible();
  });

  it('filters the list by the text typed into a search the host placed, over six presets or fewer', async () => {
    await mount({
      presets: [intro, divided(1), divided(2)],
      parts: (
        <>
          <EditorPresetsPanelHeader />
          <EditorPresetsPanelSearch />
          <EditorPresetsPanelList />
        </>
      ),
    });
    await vi.waitFor(() => expect(rows().elements()).toHaveLength(3));

    await userEvent.fill(page.getByRole('searchbox', { name: 'Search presets' }), 'divided 2');

    await vi.waitFor(() =>
      expect(
        rows()
          .elements()
          .map((row) => row.textContent),
      ).toEqual(['Divided 2']),
    );
  });
});
