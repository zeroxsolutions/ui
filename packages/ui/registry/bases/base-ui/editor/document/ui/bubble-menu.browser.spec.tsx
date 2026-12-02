import { HttpResponse, http } from 'msw';
import { setupWorker } from 'msw/browser';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { DocJSON, EditorFeature, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { findElement } from '../../../../../../src/test/document-editor';
import STAND_IN_IMAGE from '../../../../../../test/visual-stand-in.svg?raw';
import { playMotion } from '../../../../../../test/motion';
import { clickTooltipOf } from '../../../../../../test/tooltip';
import { heldUpload, pasteImage } from '../../../../../../test/uploads';
import { image } from '../features/image/image';
import { Dialog, DialogContent, DialogTitle } from '../../../ui/dialog';
import { standardKit } from '../features/standard/index';
import { table } from '../features/table/index';
import { DocumentEditor } from '../react/document-editor';
import { BubbleMenu, type BubbleMenuProps } from './bubble-menu';

// The documents' images are answered here, so the image block is laid out when the image arrives; left to the
// network, `cdn.test` fails whenever the machine's resolver gives up, and a block hovered before that has moved.
const imageHost = setupWorker(
  http.get(
    'https://cdn.test/*',
    () => new HttpResponse(STAND_IN_IMAGE, { headers: { 'Content-Type': 'image/svg+xml' } }),
  ),
);

beforeAll(() => imageHost.start({ quiet: true, onUnhandledRequest: 'bypass' }));
afterAll(() => imageHost.stop());

const notes: DocJSON = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Notes for the bay' }] },
    { type: 'image', attrs: { src: 'https://cdn.test/old.png', alt: 'Bay' } },
    { type: 'paragraph', content: [{ type: 'text', text: 'Trip' }] },
  ],
};

/** A host's command that leaves the editor alone. */
const IDLE = 'idle';

function Harness({
  features,
  content = notes,
  messages,
  items,
  last = false,
  afterRun,
  dropFirst = false,
  onReady,
}: {
  features: EditorFeature[];
  content?: DocJSON;
  messages?: BubbleMenuProps['messages'];
  items?: BubbleMenuProps['items'];
  /** Puts nothing focusable after the editor. */
  last?: boolean;
  /** What a host's command does once it has run. */
  afterRun?(): void;
  /** Takes the first item out of the bar once a command has run, as a host whose items depend on it does. */
  dropFirst?: boolean;
  onReady(editor: IEditor): void;
}): ReactNode {
  const [bubble] = useState(() => collectUiContributions(features).bubble);
  const [commands, setCommands] = useState<IEditor>();
  const [ran, setRan] = useState(false);
  const shown = items ?? bubble;
  return (
    <div className="style-nova" style={{ padding: '80px' }}>
      <button type="button">Before</button>
      <DocumentEditor
        features={features}
        content={content}
        onReady={(ready) => {
          const run: IEditor['run'] = (...command) => {
            const done = command[0] === IDLE || ready.run(...command);
            afterRun?.();
            setRan(true);
            return done;
          };
          setCommands(afterRun || dropFirst ? { ...ready, run } : ready);
          onReady(ready);
        }}
      />
      {commands && (
        <BubbleMenu editor={commands} items={dropFirst && ran ? shown.slice(1) : shown} messages={messages} />
      )}
      {!last && <input aria-label="Next field" />}
      <p>Outside the editor</p>
    </div>
  );
}

async function mount(
  features: EditorFeature[],
  options: Omit<ComponentProps<typeof Harness>, 'features' | 'onReady'> = {},
): Promise<IEditor> {
  let ready: IEditor | null = null;
  await render(<Harness {...options} features={features} onReady={(editor) => (ready = editor)} />);
  return vi.waitFor(() => {
    if (ready === null || document.querySelector('.ProseMirror') === null) throw new Error('the editor is not mounted');
    return ready;
  });
}

const bubble = (): Element | null => page.getByTestId('bubble-menu').query();

/** Resolves once the browser has drawn two frames, by when a command's own focus has landed. */
async function settledFrames(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** Selects the words of the paragraph holding "Notes" and waits for the bubble over them. */
async function selectNotes(): Promise<void> {
  await userEvent.tripleClick(page.getByText('Notes for the bay'));
  await vi.waitFor(() => expect(bubble()).not.toBeNull());
}

describe('the bubble menu', () => {
  it('hides once a pasted image puts a block in place of the selected text', async () => {
    const { upload, calls } = heldUpload();
    await mount([standardKit(), image({ upload })]);
    await selectNotes();

    await pasteImage();

    await vi.waitFor(() => expect(calls).toHaveLength(1));
    await vi.waitFor(() => expect(bubble()).toBeNull());
  });

  it('stays hidden over a caret, and shows once the caret takes a word', async () => {
    await mount([standardKit(), image()]);
    await userEvent.click(page.getByText('Trip'));
    await userEvent.keyboard('{End}');
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();

    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');

    await expect.element(page.getByTestId('bubble-menu')).toBeVisible();
  });

  it('stays hidden over a selected image', async () => {
    const editor = await mount([standardKit(), image()]);
    await expect
      .poll(() => {
        const drawn = page.getByRole('img', { name: 'Bay' }).element() as HTMLImageElement;
        return drawn.complete && drawn.naturalWidth > 0;
      })
      .toBe(true);
    // The image's own controls cover it, so it is picked up by its grip, whose menu is then closed.
    // The pointer rests on the image's block, which holds the image with its Edit control and
    // resize handles over it.
    await userEvent.hover(page.getByTestId('block-layout'));
    await userEvent.click(page.getByRole('button', { name: 'Block handle' }));
    await userEvent.keyboard('{Escape}');

    await vi.waitFor(() => expect(editor.getSelection()).toMatchObject({ isNode: true }));
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
  });

  it('hides once a command puts a block in place of the selected text', async () => {
    const editor = await mount([standardKit(), image()]);
    await selectNotes();

    editor.run('insertImage', { src: 'https://cdn.test/cat.png' });

    await vi.waitFor(() => expect(JSON.stringify(editor.getJSON())).toContain('https://cdn.test/cat.png'));
    await vi.waitFor(() => expect(bubble()).toBeNull());
  });
});

describe('the bubble menu as a toolbar', () => {
  it('is named by its messages', async () => {
    await mount([standardKit()], { content: plain, messages: { label: 'Mise en forme' } });
    await selectNotes();

    await expect.element(page.getByRole('toolbar', { name: 'Mise en forme' })).toBeVisible();
  });

  it('is entered by Alt+F10 from the selected text, one Tab stop, the arrow keys, Home and End moving between its controls', async () => {
    await mount([standardKit()], { content: plain });
    await selectNotes();
    const controls = page.getByRole('toolbar', { name: 'Selection formatting' }).getByRole('button');

    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    await expect.element(controls.first()).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(controls.nth(1)).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(controls.last()).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(controls.first()).toHaveFocus();

    await userEvent.tab();
    expect(bubble()?.contains(document.activeElement) ?? false).toBe(false);
  });
});

describe("the bubble menu and the text's focus", () => {
  it.each(['Bold', 'Align center', 'Text color'])(
    'keeps the focus and the selection in the text as the tooltip of %s is clicked',
    async (name) => {
      const editor = await mount([standardKit()], { content: plain });
      await selectNotes();

      await clickTooltipOf(page.getByRole('toolbar').getByRole('button', { name, exact: true }));
      await expect.element(page.getByRole('toolbar')).toBeVisible();
      await userEvent.keyboard('Tides');

      await vi.waitFor(() => expect(editor.getText()).toContain('Tides'));
      expect(editor.getText()).not.toContain('Notes');
    },
  );

  it('gives the focus back to the text when a command run from the bar by a key leaves no selection', async () => {
    const editor = await mount([standardKit()], {
      content: plain,
      items: [{ id: 'cut', title: 'Delete', command: 'deleteSelection' }],
    });
    await selectNotes();

    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    await expect.element(page.getByRole('button', { name: 'Delete' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(bubble()).toBeNull());
    await userEvent.keyboard('Tides');

    await vi.waitFor(() => expect(editor.getText()).toContain('Tides'));
  });

  it.each(['the text', 'the bar'])(
    'closes on a click outside while the focus is in %s, and leaves the focus out of the text',
    async (where) => {
      const editor = await mount([standardKit()], { content: plain });
      await selectNotes();
      if (where === 'the bar') {
        await userEvent.keyboard('{Alt>}{F10}{/Alt}');
        await expect.element(page.getByRole('button', { name: 'Bold' })).toHaveFocus();
      }

      await userEvent.click(page.getByText('Outside the editor'));

      await vi.waitFor(() => expect(bubble()).toBeNull());
      expect(editor.isFocused()).toBe(false);
    },
  );
});

const next = () => page.getByRole('textbox', { name: 'Next field' });
const bold = () => page.getByRole('toolbar').getByRole('button', { name: 'Bold' });
const cut: BubbleMenuProps['items'] = [{ id: 'cut', title: 'Delete', command: 'deleteSelection' }];

/** Moves from the selected text into the bar, as a writer's keyboard does. */
async function enterBar(): Promise<void> {
  await userEvent.keyboard('{Alt>}{F10}{/Alt}');
  await vi.waitFor(() => expect(bubble()?.contains(document.activeElement)).toBe(true));
}

/** Keeps the bar drawn once it closes, as a style's closing animation does, until the animation answered is finished. */
function holdFadeOut(): Animation {
  return (bubble() as Element).animate({ opacity: [1, 0] }, { duration: 60_000 });
}

describe('the bubble menu closed by a key run in it', () => {
  it('leaves the focus where the command then moved it', async () => {
    const editor = await mount([standardKit()], {
      content: plain,
      items: cut,
      afterRun: () => next().element().focus(),
    });
    await selectNotes();
    await enterBar();

    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
    await userEvent.keyboard('Tides');

    await expect.element(next()).toHaveValue('Tides');
    expect(editor.getText()).not.toContain('Tides');
  });

  it.each(['another field', "the page's own text"])(
    'leaves the focus where a click on %s put it as it fades out',
    async (where) => {
      const editor = await mount([standardKit()], { content: plain, items: cut });
      await selectNotes();
      const fading = holdFadeOut();
      await enterBar();
      await userEvent.keyboard('{Enter}');
      await expect.element(page.getByTestId('bubble-menu')).toHaveAttribute('data-closed');

      await userEvent.click(where === 'another field' ? next() : page.getByText('Outside the editor'));
      fading.finish();
      await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
      await userEvent.keyboard('Tides');

      expect(editor.isFocused()).toBe(false);
      expect(editor.getText()).not.toContain('Tides');
    },
  );
});

/** Whether Tab went on past the page's end; a focus dropped on body leaves the page holding it. */
const leftPage = () => !document.hasFocus();

describe('Tab with the bubble menu open', () => {
  it.each(['the text', 'the bar'])('closes it and moves from %s to the control after the editor', async (where) => {
    await mount([standardKit()], { content: plain });
    await selectNotes();
    if (where === 'the bar') await enterBar();

    await userEvent.tab();

    await expect.element(next()).toHaveFocus();
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
  });

  it.each(['the text', 'the bar'])('goes on past the page from %s, with nothing after the editor', async (where) => {
    await mount([standardKit()], { content: plain, last: true });
    await selectNotes();
    if (where === 'the bar') await enterBar();

    await userEvent.tab();

    await vi.waitFor(() => expect(leftPage()).toBe(true));
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
  });

  it('moves back from the bar with Shift to the text and its selection', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    await enterBar();
    await userEvent.keyboard('{ArrowRight}');

    await userEvent.tab({ shift: true });
    await expect.element(page.getByRole('toolbar')).toBeVisible();
    await userEvent.keyboard('Tides');

    await vi.waitFor(() => expect(editor.getText()).toContain('Tides'));
    expect(editor.getText()).not.toContain('Notes');
  });

  it('still nests a list item whose text is selected', async () => {
    const item = (text: string) => ({ type: 'listItem', content: [line(text)] });
    const editor = await mount([standardKit()], {
      content: { type: 'doc', content: [{ type: 'bulletList', content: [item('Rope'), item('Notes for the bay')] }] },
    });
    await selectNotes();

    await userEvent.tab();

    await vi.waitFor(() => expect(editor.getJSON().content?.[0].content).toHaveLength(1));
    expect(editor.isFocused()).toBe(true);
    await expect.element(page.getByRole('toolbar')).toBeVisible();
  });

  it('still moves to the next cell of a table whose text is selected', async () => {
    const cell = (text: string) => ({ type: 'tableCell', content: [line(text)] });
    const editor = await mount([standardKit(), table()], {
      content: {
        type: 'doc',
        content: [
          { type: 'table', content: [{ type: 'tableRow', content: [cell('Notes for the bay'), cell('Rope')] }] },
        ],
      },
    });
    await selectNotes();
    const { from } = editor.getSelection();

    await userEvent.tab();

    await vi.waitFor(() => expect(editor.getSelection().from).toBeGreaterThan(from));
    expect(editor.isFocused()).toBe(true);
  });

  it('leaves the text as it fades out, with nothing after the editor', async () => {
    await mount([standardKit()], { content: plain, last: true });
    await selectNotes();
    const fading = holdFadeOut();

    await userEvent.tab();

    await expect.element(page.getByTestId('bubble-menu')).toHaveAttribute('data-closed');
    expect(leftPage()).toBe(true);
    fading.finish();
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
  });
});

describe('a key pressed in the bubble menu', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('runs a toggle with %s, the bar shown and the focus on it, twice over', async (_name, key) => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    const before = editor.getSelection();
    await enterBar();

    for (const pressed of ['true', 'false']) {
      await userEvent.keyboard(key);
      await expect.element(bold()).toHaveAttribute('aria-pressed', pressed);
      // The command's own focus comes a frame after it, so the bar is read once that frame is past.
      await settledFrames();
      await expect.element(bold()).toHaveFocus();
      expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
    }
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(page.getByRole('toolbar').getByRole('button', { name: 'Italic' })).toHaveFocus();
  });

  it('goes back from the bar to the text and its selection on Escape, closing nothing else', async () => {
    let ready: IEditor | undefined;
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Letter</DialogTitle>
          <Harness features={[standardKit()]} content={plain} onReady={(editor) => (ready = editor)} />
        </DialogContent>
      </Dialog>,
    );
    await selectNotes();
    await enterBar();

    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('toolbar')).toBeVisible();
    await expect.element(page.getByRole('dialog', { name: 'Letter' })).toBeVisible();
    await userEvent.keyboard('Tides');

    await vi.waitFor(() => expect(ready?.getText()).toContain('Tides'));
    expect(ready?.getText()).not.toContain('Notes');
  });
});

const line = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

const plain: DocJSON = { type: 'doc', content: [line('Notes for the bay'), line('Trip')] };

const mixed: DocJSON = {
  type: 'doc',
  content: [
    line('Notes for the bay'),
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Tides' }] },
    { type: 'blockquote', content: [line('Said the keeper')] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [line('Rope')] }] },
  ],
};

/** The `textAlign` of every paragraph and heading in `editor`'s document, in order. */
function alignments(editor: IEditor): unknown[] {
  const found: unknown[] = [];
  const walk = (node: { type: string; attrs?: Record<string, unknown>; content?: unknown[] }) => {
    if (node.type === 'paragraph' || node.type === 'heading') found.push(node.attrs?.textAlign ?? null);
    for (const child of node.content ?? []) walk(child as typeof node);
  };
  walk(editor.getJSON());
  return found;
}

/** The marks on the text of the first paragraph. */
const firstMarks = (editor: IEditor) => editor.getJSON().content?.[0]?.content?.[0]?.marks ?? [];

async function openColors(): Promise<void> {
  await userEvent.click(page.getByRole('button', { name: 'Text color' }));
  await expect.element(page.getByRole('dialog', { name: 'Text color' })).toBeVisible();
}

const swatch = (group: 'Text color' | 'Background', name: string) =>
  page.getByRole('dialog', { name: 'Text color' }).getByRole('group', { name: group }).getByRole('button', { name });

describe('the bubble menu text alignment', () => {
  it('aligns every paragraph the selection touches, in a quote and a list too', async () => {
    const editor = await mount([standardKit()], { content: mixed });
    await userEvent.click(page.getByText('Notes for the bay'));
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await vi.waitFor(() => expect(bubble()).not.toBeNull());

    await userEvent.click(
      page.getByRole('group', { name: 'Text alignment' }).getByRole('button', { name: 'Align center' }),
    );

    // The editor keeps an empty line after the list, which the selection takes too.
    await vi.waitFor(() => expect(alignments(editor)).toEqual(['center', 'center', 'center', 'center', 'center']));
  });

  it('keeps every control in view on a screen narrower than its row, the colours and justify included', async () => {
    await page.viewport(320, 800);
    onTestFinished(() => page.viewport(414, 896));
    await mount([standardKit()], { content: plain });
    await selectNotes();

    const controls = page.getByRole('toolbar').getByRole('button');
    await expect.element(page.getByRole('toolbar').getByRole('button', { name: 'Text color' })).toBeVisible();
    for (const control of controls.all()) await expect.element(control).toBeInViewport({ ratio: 0.99 });
  });

  it('offers justify in the Document Editor and shows the alignment the selection has', async () => {
    await mount([standardKit()], {
      content: { type: 'doc', content: [{ ...line('Notes for the bay'), attrs: { textAlign: 'end' } }] },
    });
    await selectNotes();

    const group = page.getByRole('group', { name: 'Text alignment' });
    await expect.element(group.getByRole('button', { name: 'Justify' })).toBeVisible();
    await expect.element(group.getByRole('button', { name: 'Align right' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('the bubble menu colours', () => {
  it('colours the selection red with the textColor mark, and Default takes it away', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    await openColors();

    await userEvent.click(swatch('Text color', 'Red'));
    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([{ type: 'textColor', attrs: { token: 'red' } }]));

    await expect.element(swatch('Text color', 'Red')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(swatch('Text color', 'Default'));
    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([]));
  });

  it('sets a background beside the text colour', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    await openColors();

    await userEvent.click(swatch('Background', 'Amber'));

    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([{ type: 'textBackground', attrs: { token: 'amber' } }]));
  });

  it('presses the swatch picked as the colour lands, and Default no longer', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    await openColors();
    const amber = swatch('Background', 'Amber').element();
    const fallback = swatch('Background', 'Default').element();
    // Read as the editor draws the colour, before the browser draws another frame.
    const seen: string[] = [];
    const text = (await findElement('.ProseMirror')) as HTMLElement;
    const drawn = new MutationObserver(() => {
      if (seen.length === 0 && text.querySelector('[data-bg=amber]')) {
        seen.push(`${amber.getAttribute('aria-pressed')} ${fallback.getAttribute('aria-pressed')}`);
      }
    });
    drawn.observe(text, { subtree: true, childList: true, attributes: true });

    await userEvent.click(amber);

    await vi.waitFor(() => expect(seen).toHaveLength(1));
    drawn.disconnect();
    expect(seen).toEqual(['true false']);
    expect(firstMarks(editor)).toEqual([{ type: 'textBackground', attrs: { token: 'amber' } }]);
  });

  it('opens on a selection that carries a background with its swatch pressed', async () => {
    const amber: DocJSON = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Notes for the bay', marks: [{ type: 'textBackground', attrs: { token: 'amber' } }] },
          ],
        },
        line('Trip'),
      ],
    };
    await mount([standardKit()], { content: amber });
    await selectNotes();
    await openColors();

    expect(swatch('Background', 'Amber').element().getAttribute('aria-pressed')).toBe('true');
    expect(swatch('Background', 'Default').element().getAttribute('aria-pressed')).toBe('false');
    expect(swatch('Text color', 'Default').element().getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the bubble and the selection while the menu is open', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    const before = editor.getSelection();
    await openColors();

    expect(bubble()).not.toBeNull();
    expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
    await userEvent.click(swatch('Text color', 'Blue'));
    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([{ type: 'textColor', attrs: { token: 'blue' } }]));
    expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
  });

  it('moves between the swatches by keyboard', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    await openColors();

    await vi.waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Default'));
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}');

    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([{ type: 'textColor', attrs: { token: 'primary' } }]));
  });
});

describe('the bubble menu colours, as their menu animates', () => {
  playMotion();

  it('gives the editor its focus back on Escape at once, so an undo right after takes the colour away', async () => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    await openColors();
    await userEvent.click(swatch('Text color', 'Red'));
    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([{ type: 'textColor', attrs: { token: 'red' } }]));

    await userEvent.keyboard('{Escape}{ControlOrMeta>}z{/ControlOrMeta}');

    await vi.waitFor(() => expect(firstMarks(editor)).toEqual([]));
  });
});

describe('the bubble menu over a live selection', () => {
  it('closes on a click outside, and on no Tab into it, after a key-run command dropped the focus', async () => {
    const editor = await mount([standardKit()], {
      content: plain,
      items: [{ id: 'drop', title: 'Drop', command: IDLE }],
      afterRun: () => (document.activeElement as HTMLElement).blur(),
    });
    await selectNotes();
    await enterBar();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(document.body);

    await userEvent.click(page.getByText('Outside the editor'));

    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
    expect(editor.isFocused()).toBe(false);
  });

  it('is not entered by the Tab after a key-run command dropped the focus', async () => {
    await mount([standardKit()], {
      content: plain,
      items: [{ id: 'drop', title: 'Drop', command: IDLE }],
      afterRun: () => (document.activeElement as HTMLElement).blur(),
    });
    await selectNotes();
    await enterBar();
    await userEvent.keyboard('{Enter}');

    await userEvent.tab();

    expect(bubble()?.contains(document.activeElement) ?? false).toBe(false);
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();
  });

  it.each(['with the text focused', 'with no focus of its own'])(
    'stays, and is entered again, as a command %s removes the control pressed',
    async (how) => {
      const editor = await mount([standardKit()], {
        content: plain,
        items: [
          { id: 'once', title: 'Once', command: how === 'with the text focused' ? 'focus' : IDLE },
          { id: 'twice', title: 'Twice', command: 'focus' },
        ],
        dropFirst: true,
      });
      await selectNotes();
      const before = editor.getSelection();
      await enterBar();

      await userEvent.keyboard('{Enter}');
      await expect.element(page.getByRole('button', { name: 'Once' })).not.toBeInTheDocument();
      await settledFrames();

      await expect.element(page.getByTestId('bubble-menu')).not.toHaveAttribute('data-closed');
      if (!bubble()?.contains(document.activeElement)) await enterBar();
      await expect.element(page.getByRole('button', { name: 'Twice' })).toHaveFocus();
      expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
    },
  );

  it.each(['a key', 'the mouse'])('is back after a colour picked with %s, then Escape', async (how) => {
    const editor = await mount([standardKit()], { content: plain });
    await selectNotes();
    const before = editor.getSelection();
    if (how === 'the mouse') {
      await openColors();
      await userEvent.click(swatch('Text color', 'Muted'));
    } else {
      await enterBar();
      await userEvent.keyboard('{End}{Enter}');
      await expect.element(page.getByRole('dialog', { name: 'Text color' })).toBeVisible();
      await expect.element(swatch('Text color', 'Default')).toHaveFocus();
      await userEvent.keyboard('{ArrowRight} ');
    }
    await vi.waitFor(() => expect(firstMarks(editor)).toHaveLength(1));

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(editor.isFocused()).toBe(true));

    await expect.element(page.getByRole('toolbar')).toBeVisible();
    await enterBar();
    expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
  });

  it('is back on Shift+Tab from the field after the editor', async () => {
    const editor = await mount([standardKit()], { content: plain });
    // By the keyboard: soon after a click in the text, the engine takes the caret the browser puts at its start on focus.
    await userEvent.click(page.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await expect.element(page.getByRole('toolbar')).toBeVisible();
    const before = editor.getSelection();
    await userEvent.click(next());
    await expect.element(page.getByTestId('bubble-menu')).not.toBeInTheDocument();

    await userEvent.tab({ shift: true });
    await vi.waitFor(() => expect(editor.isFocused()).toBe(true));

    await expect.element(page.getByRole('toolbar')).toBeVisible();
    await enterBar();
    expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
  });
});

describe('pasted HTML', () => {
  it('maps an inline colour that names a hue and an alignment, and drops the rest', async () => {
    const editor = await mount([standardKit()], { content: plain });
    const html =
      '<p>Lead-in</p><p style="color:#ff0000;text-align:right;width:300px;background:rgb(1,2,3)">Loud</p>' +
      '<p><span style="color:red">Red</span> <span style="color:#00ff00">Hex</span></p>';
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }) })]);
    await userEvent.click(page.getByText('Trip'));
    await userEvent.keyboard('{End}');
    await userEvent.paste();

    await vi.waitFor(() => expect(editor.getText()).toContain('Hex'));
    const json = editor.getJSON();
    const loud = json.content?.find((node) => node.content?.[0]?.text?.startsWith('Loud'));
    expect(loud?.attrs?.textAlign).toBe('end');
    const red = json.content?.flatMap((node) => node.content ?? []).find((node) => node.text === 'Red');
    expect(red?.marks).toEqual([{ type: 'textColor', attrs: { token: 'red' } }]);
    expect(JSON.stringify(json)).not.toMatch(/\d+px|#[0-9a-f]{3,8}|rgb\(/i);
  });
});
