import { useState, type ReactNode } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { DocJSON, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { centreOf, glide, mouse, pageScale, pressAt, touch, type Point } from '../../../../../../test/pointer';
import { moveOntoTooltipOf, openTooltipOf, tooltip } from '../../../../../../test/tooltip';
import { Dialog, DialogContent, DialogTitle } from '../../../ui/dialog';
import { TooltipTrigger } from '../../../ui/tooltip';
import { standardKit } from '../features/index';
import { DocumentEditor, DocumentEditorContent, DocumentEditorToolbar } from '../react/document-editor';
import { BubbleMenu } from './bubble-menu';
import { EditorTooltip, EditorTooltipContent, EditorTooltipProvider } from './editor-tooltip';

const WORDS = 'harbor lantern tide anchor compass mooring '.repeat(8).trim();
const content: DocJSON = {
  type: 'doc',
  content: [1, 2, 3, 4, 5].map(() => ({ type: 'paragraph', content: [{ type: 'text', text: WORDS }] })),
};

const short: DocJSON = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Harbor' }] }] };

const features = [standardKit()];
const { bubble } = collectUiContributions(features);

/** An editor under its toolbar at the page's top, where a tooltip has no room but over the text's first lines. */
function Letter({
  onReady,
  withBubble = false,
  editable,
  bare = false,
  room,
}: {
  onReady(editor: IEditor): void;
  withBubble?: boolean;
  editable?: boolean;
  /** Draws no toolbar, so a bubble over the first line has no room above it. */
  bare?: boolean;
  /** The space above, where the toolbar's tooltips open instead. */
  room?: number;
}): ReactNode {
  const [editor, setEditor] = useState<IEditor>();
  return (
    <div className="style-nova" style={{ paddingTop: room }}>
      <DocumentEditor
        features={features}
        content={content}
        editable={editable}
        onReady={(ready) => {
          setEditor(ready);
          onReady(ready);
        }}
      >
        {!bare && <DocumentEditorToolbar />}
        <DocumentEditorContent />
      </DocumentEditor>
      {withBubble && editor && <BubbleMenu editor={editor} items={bubble} />}
      <p>Outside the editor</p>
    </div>
  );
}

async function mount(
  options: { withBubble?: boolean; editable?: boolean; bare?: boolean; room?: number } = {},
): Promise<IEditor> {
  let ready: IEditor | undefined;
  await render(<Letter {...options} onReady={(editor) => (ready = editor)} />);
  return vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
}

const formatting = () => page.getByRole('toolbar', { name: 'Formatting', exact: true });
const italic = () => formatting().getByRole('button', { name: 'Italic', exact: true });
const bold = () => formatting().getByRole('button', { name: 'Bold', exact: true });

/** Selects a word away from where the tooltips open, through the editor. */
async function selectFirst(editor: IEditor): Promise<void> {
  await userEvent.tripleClick(page.getByRole('textbox').getByRole('paragraph').nth(3));
  await vi.waitFor(() => expect(editor.getSelection().empty).toBe(false));
}

/** What the browser hits at `point`. */
const hitAt = ({ x, y }: Point) => document.elementFromPoint(x, y);

const inText = (point: Point) => page.getByRole('textbox').element().contains(hitAt(point));

describe("a toolbar's tooltip under the pointer", () => {
  it.each([
    ['in small steps', 10],
    ["at a hand's speed", 4],
    ['at once', 1],
  ])('stays open as the pointer moves onto it %s, and closes once it leaves both', async (_how, steps) => {
    await mount();
    const from = await openTooltipOf(italic(), 'Italic');
    const on = centreOf(tooltip().element());

    await glide(from, on, steps);
    await vi.waitFor(() => expect(inText(on)).toBe(true));
    await expect.element(tooltip()).toBeVisible();

    await glide(on, centreOf(page.getByText('Outside the editor').element()), steps);
    await expect.element(tooltip()).not.toBeInTheDocument();
  });

  it('closes once the pointer leaves its control for the page', async () => {
    await mount();
    const from = await openTooltipOf(italic(), 'Italic');

    await glide(from, { x: from.x, y: window.innerHeight - 5 });

    await expect.element(tooltip()).not.toBeInTheDocument();
  });

  it('closes once the pointer leaves the page from it', async () => {
    await mount();
    const on = await moveOntoTooltipOf(italic(), 'Italic');

    await mouse('hover', { x: on.x, y: window.innerHeight + 10 });

    await expect.element(tooltip()).not.toBeInTheDocument();
  });

  it('stays open back on its control from it, and as the pointer rests in the gap between them', async () => {
    await mount();
    const on = await moveOntoTooltipOf(italic(), 'Italic');
    const control = italic().element().getBoundingClientRect();
    const gap = { x: on.x, y: (control.bottom + tooltip().element().getBoundingClientRect().top) / 2 };

    await glide(on, gap);
    await expect.element(tooltip()).toBeVisible();
    await glide(gap, centreOf(italic().element()));
    await expect.element(tooltip()).toBeVisible();
  });

  it('stays as long as the pointer does, whatever time passes', async () => {
    await mount();
    await moveOntoTooltipOf(italic(), 'Italic');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    vi.advanceTimersByTime(600_000);

    expect(tooltip().element().textContent).toBe('Italic');
  });

  it('stays as the focus leaves its control with the pointer still on it', async () => {
    await mount();
    const at = await openTooltipOf(italic(), 'Italic');
    italic().element().focus();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    (italic().element() as HTMLElement).blur();
    vi.advanceTimersByTime(1000);
    // A move is read after what the focus leaving has drawn.
    await mouse('hover', { x: at.x + 1, y: at.y });

    expect(tooltip().element().textContent).toBe('Italic');
  });

  it('opens for no touch, and leaves the control its tap', async () => {
    await mount();
    const at = centreOf(italic().element());

    await touch('start', at);
    await touch('end', at);

    await expect.element(italic()).toHaveAttribute('aria-pressed', 'true');
    expect(tooltip().query()).toBeNull();
  });

  it('gives way to the tooltip of the next control along the bar', async () => {
    await mount();
    await moveOntoTooltipOf(bold(), 'Bold');

    await userEvent.hover(italic());

    await expect.element(tooltip().filter({ hasText: 'Italic' })).toBeVisible();
    await expect.element(tooltip().filter({ hasText: 'Bold' })).not.toBeInTheDocument();
  });
});

describe("a toolbar's tooltip over the text", () => {
  it('lets one press put the caret in the text under it', async () => {
    const editor = await mount();
    const on = await moveOntoTooltipOf(italic(), 'Italic');

    await pressAt(on);

    await vi.waitFor(() => expect(editor.isFocused()).toBe(true));
    const caret = editor.getSelection();
    expect(caret.empty).toBe(true);
    expect(caret.from).toBeGreaterThan(1);
  });

  it('lets one drag select in the text under it', async () => {
    const editor = await mount();
    const on = await moveOntoTooltipOf(italic(), 'Italic');

    await mouse('press', on);
    for (let step = 1; step <= 5; step += 1) await mouse('move', { x: on.x + step * 24, y: on.y });
    await mouse('release', { x: on.x + 120, y: on.y });

    await vi.waitFor(() => expect(editor.getSelection().empty).toBe(false));
    expect(WORDS).toContain(String(getSelection()));
  });

  it('lets a double click select the word under it', async () => {
    await mount();
    const on = await moveOntoTooltipOf(italic(), 'Italic');

    await pressAt(on, 2);

    await vi.waitFor(() => expect(WORDS.split(' ')).toContain(String(getSelection()).trim()));
  });

  it("lets a double click select the word of a read-only document's text", async () => {
    await mount({ editable: false });
    const on = await moveOntoTooltipOf(italic(), 'Italic');

    await pressAt(on, 2);

    await vi.waitFor(() => expect(WORDS.split(' ')).toContain(String(getSelection()).trim()));
  });

  it('keeps the focus in the text as it is pressed', async () => {
    const editor = await mount();
    await selectFirst(editor);
    const text = page.getByRole('textbox').element();
    const blurred = vi.fn();
    text.addEventListener('blur', blurred);

    await pressAt(await moveOntoTooltipOf(italic(), 'Italic'));

    expect(editor.isFocused()).toBe(true);
    expect(blurred).not.toHaveBeenCalled();
  });

  it('takes a press over another control, which stays unpressed, its own tooltip closed', async () => {
    const editor = await mount();
    // A control a host draws over the text, where the tooltip opens.
    const from = await openTooltipOf(italic(), 'Italic');
    const box = tooltip().element().getBoundingClientRect();
    const other = document.createElement('button');
    const pressed = vi.fn();
    other.textContent = 'Other';
    const left = box.left + box.width / 2;
    other.style.cssText = `position:fixed;top:${box.top}px;left:${left}px;height:${box.height}px;width:200px`;
    other.addEventListener('click', pressed);
    document.body.append(other);
    const middle = box.top + box.height / 2;

    await glide(from, { x: box.left + box.width / 4, y: middle });
    await glide({ x: box.left + box.width / 4, y: middle }, { x: box.left + (box.width * 3) / 4, y: middle });
    await pressAt({ x: box.left + (box.width * 3) / 4, y: middle });
    other.remove();

    expect(pressed).not.toHaveBeenCalled();
    expect(editor.isFocused()).toBe(false);
  });
});

describe("a toolbar's tooltip on a page pinched to twice its size", () => {
  it.each(['stays open under the pointer, and closes away from both', 'lets one press through to the text under it'])(
    '%s',
    async (what) => {
      const editor = await mount();
      await pageScale(2);
      onTestFinished(() => pageScale(1));
      expect(window.top?.visualViewport?.scale).toBe(2);
      const from = centreOf(italic().element());
      await glide({ x: from.x - 4, y: from.y }, from);
      await expect.element(tooltip()).toHaveTextContent('Italic');
      const on = centreOf(tooltip().element());
      await glide(from, on);
      await expect.element(tooltip()).toBeVisible();
      expect(inText(on)).toBe(true);

      if (what.startsWith('stays')) {
        await glide(on, { x: on.x, y: on.y + 120 });
        await expect.element(tooltip()).not.toBeInTheDocument();
        return;
      }
      await pressAt(on);
      await vi.waitFor(() => expect(editor.isFocused()).toBe(true));
      expect(editor.getSelection().empty).toBe(true);
    },
  );
});

describe("Escape with a toolbar's tooltip open", () => {
  it.each(['its control', 'the tooltip'])(
    'closes it with the pointer on %s, the focus and the selection left in the text',
    async (where) => {
      const editor = await mount();
      await selectFirst(editor);
      const before = editor.getSelection();
      if (where === 'its control') await openTooltipOf(italic(), 'Italic');
      else await moveOntoTooltipOf(italic(), 'Italic');

      await userEvent.keyboard('{Escape}');

      await expect.element(tooltip()).not.toBeInTheDocument();
      expect(editor.isFocused()).toBe(true);
      expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
    },
  );

  it('closes it alone in a dialog, which the next Escape closes', async () => {
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Letter</DialogTitle>
          <DocumentEditor features={features} content={short}>
            <DocumentEditorToolbar />
            <DocumentEditorContent />
          </DocumentEditor>
        </DialogContent>
      </Dialog>,
    );
    const dialog = page.getByRole('dialog', { name: 'Letter' });
    await expect.element(italic()).toBeVisible();
    await moveOntoTooltipOf(italic(), 'Italic');

    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).not.toBeInTheDocument();
    await expect.element(dialog).toBeVisible();

    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it.each(['the text', 'the bar'])('closes a tooltip of the bubble alone, with the focus in %s', async (where) => {
    const editor = await mount({ withBubble: true });
    await selectFirst(editor);
    const before = editor.getSelection();
    const bar = page.getByRole('toolbar', { name: 'Selection formatting' });
    await expect.element(bar).toBeVisible();
    if (where === 'the bar') {
      await userEvent.keyboard('{Alt>}{F10}{/Alt}');
      await vi.waitFor(() => expect(bar.element().contains(document.activeElement)).toBe(true));
    }
    const held = document.activeElement;
    await openTooltipOf(bar.getByRole('button', { name: 'Strike', exact: false }), 'Strike');

    await userEvent.keyboard('{Escape}');

    await expect.element(tooltip()).not.toBeInTheDocument();
    await expect.element(bar).toBeVisible();
    expect(document.activeElement).toBe(held);
    expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
  });
});

describe("Escape with a tooltip the keyboard's focus opened", () => {
  const bar = () => page.getByRole('toolbar', { name: 'Selection formatting' });
  const tipOf = (name: string) => tooltip().filter({ hasText: name });

  /** A page that holds both bars at once, with no scroll. */
  async function roomy(): Promise<void> {
    await page.viewport(1000, 700);
    onTestFinished(() => page.viewport(414, 896));
  }

  /** Selects a paragraph, unless one is, and moves by key to the bubble's control `name`, whose tooltip opens. */
  async function enterBubble(editor: IEditor, name: string): Promise<HTMLElement> {
    if (editor.getSelection().empty) await selectFirst(editor);
    await expect.element(bar()).toBeVisible();
    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    await vi.waitFor(() => expect(bar().element().contains(document.activeElement)).toBe(true));
    const control = bar().getByRole('button', { name, exact: false });
    for (let moves = 0; moves < 20 && document.activeElement !== control.element(); moves += 1) {
      await userEvent.keyboard('{ArrowRight}');
    }
    expect(document.activeElement).toBe(control.element());
    await expect.element(tipOf(name)).toBeVisible();
    return control.element() as HTMLElement;
  }

  it('closes it alone in the bubble, and the next gives the text its focus and selection', async () => {
    const editor = await mount({ withBubble: true });
    const control = await enterBubble(editor, 'Italic');
    const before = editor.getSelection();

    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).not.toBeInTheDocument();
    expect(document.activeElement).toBe(control);
    await expect.element(bar()).toBeVisible();

    await userEvent.keyboard('{Escape}');
    expect(editor.isFocused()).toBe(true);
    expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
  });

  it('takes one press to the text where no tooltip is open', async () => {
    const editor = await mount({ withBubble: true });
    // Chromium does not call a focus moved by key from a selection the mouse made `:focus-visible`, so none opens.
    await selectFirst(editor);
    await expect.element(bar()).toBeVisible();
    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    await vi.waitFor(() => expect(bar().element().contains(document.activeElement)).toBe(true));
    expect(tooltip().query()).toBeNull();

    await userEvent.keyboard('{Escape}');

    expect(editor.isFocused()).toBe(true);
  });

  it('stays in the bubble as the pointer comes to its control and leaves, until Escape', async () => {
    const editor = await mount({ withBubble: true });
    const control = await enterBubble(editor, 'Italic');
    await userEvent.hover(bar().getByRole('button', { name: 'Italic', exact: false }));
    await userEvent.hover(page.getByText('Outside the editor'));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    vi.advanceTimersByTime(600_000);
    vi.useRealTimers();
    await expect.element(tipOf('Italic')).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(tooltip()).not.toBeInTheDocument();
    expect(document.activeElement).toBe(control);
  });

  it('leaves it closed until the focus leaves its control and returns', async () => {
    const editor = await mount({ withBubble: true });
    const control = await enterBubble(editor, 'Italic');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    await userEvent.keyboard('{Escape}');
    vi.advanceTimersByTime(5000);
    expect(document.activeElement).toBe(control);
    vi.useRealTimers();
    await expect.element(tooltip()).not.toBeInTheDocument();

    await userEvent.keyboard('{ArrowRight}{ArrowLeft}');
    await expect.element(tipOf('Italic')).toBeVisible();
  });

  it('leaves one the pointer opened closed until the pointer leaves its control and returns', async () => {
    await mount();
    const at = await openTooltipOf(italic(), 'Italic');
    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).not.toBeInTheDocument();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    await glide(at, { x: at.x + 6, y: at.y }, 3);
    vi.advanceTimersByTime(5000);
    expect(tooltip().query()).toBeNull();
    vi.useRealTimers();

    await mouse('hover', centreOf(page.getByText('Outside the editor').element()));
    await openTooltipOf(italic(), 'Italic');
  });

  it.each(['the focus came first', 'the pointer came first'])(
    'closes both as the pointer holds one control and the focus another, where %s',
    async (how) => {
      const editor = await mount({ withBubble: true });
      const strike = () => bar().getByRole('button', { name: 'Strike', exact: false });
      let control: HTMLElement;
      if (how === 'the focus came first') {
        control = await enterBubble(editor, 'Italic');
        await openTooltipOf(strike(), 'Strike');
      } else {
        await selectFirst(editor);
        await expect.element(bar()).toBeVisible();
        await openTooltipOf(strike(), 'Strike');
        control = await enterBubble(editor, 'Italic');
      }
      const at = centreOf(strike().element());
      const before = editor.getSelection();

      await userEvent.keyboard('{Escape}');
      await expect.element(tooltip()).not.toBeInTheDocument();
      expect(document.activeElement).toBe(control);
      await expect.element(bar()).toBeVisible();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      onTestFinished(() => {
        vi.useRealTimers();
      });
      await glide(at, { x: at.x + 4, y: at.y }, 2);
      vi.advanceTimersByTime(5000);
      expect(tooltip().query()).toBeNull();
      vi.useRealTimers();

      await userEvent.keyboard('{Escape}');
      expect(editor.isFocused()).toBe(true);
      expect(editor.getSelection()).toMatchObject({ from: before.from, to: before.to });
    },
  );

  it('closes both where the two are of different bars', async () => {
    await roomy();
    const editor = await mount({ withBubble: true, room: 80 });
    const control = await enterBubble(editor, 'Italic');
    await mouse('hover', centreOf(bold().element()));
    await expect.element(tipOf('Bold')).toBeVisible();
    await expect.element(tipOf('Italic')).toBeVisible();

    await userEvent.keyboard('{Escape}');

    await expect.element(tooltip()).not.toBeInTheDocument();
    expect(document.activeElement).toBe(control);
    await expect.element(bar()).toBeVisible();
  });

  it('closes the focused one, and the pointer on a control of another bar opens its own no more', async () => {
    await roomy();
    const editor = await mount({ withBubble: true, room: 80 });
    const control = await enterBubble(editor, 'Italic');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    await mouse('hover', centreOf(bold().element()));
    expect(bold().element().matches(':hover')).toBe(true);

    await userEvent.keyboard('{Escape}');
    vi.advanceTimersByTime(5000);
    expect(tipOf('Bold').query()).toBeNull();
    vi.useRealTimers();

    expect(document.activeElement).toBe(control);
    await userEvent.keyboard('{Escape}');
    expect(editor.isFocused()).toBe(true);
  });

  it('closes it alone in a dialog, which the next Escape closes', async () => {
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Letter</DialogTitle>
          <DocumentEditor features={features} content={short}>
            <DocumentEditorToolbar />
            <DocumentEditorContent />
          </DocumentEditor>
        </DialogContent>
      </Dialog>,
    );
    const dialog = page.getByRole('dialog', { name: 'Letter' });
    await userEvent.click(page.getByText('Harbor'));
    await userEvent.tab({ shift: true });
    await expect.element(tooltip()).toBeVisible();
    const held = document.activeElement;

    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).not.toBeInTheDocument();
    await expect.element(dialog).toBeVisible();
    expect(document.activeElement).toBe(held);

    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
  });
});

describe("a toolbar's tooltip over another control of its bar", () => {
  it('keeps the control from opening its own as the pointer goes from text onto it, the tooltip between', async () => {
    await render(
      <EditorTooltipProvider>
        <EditorTooltip>
          <TooltipTrigger style={{ position: 'fixed', top: 10, left: 100, width: 200, height: 24 }}>
            Alpha
          </TooltipTrigger>
          <EditorTooltipContent side="bottom">{'Alpha '.repeat(6)}</EditorTooltipContent>
        </EditorTooltip>
        <p
          contentEditable
          suppressContentEditableWarning
          style={{ position: 'fixed', top: 30, left: 0, width: 414, height: 200 }}
        >
          {WORDS}
        </p>
        <EditorTooltip>
          <TooltipTrigger style={{ position: 'fixed', top: 34, left: 200, width: 200, height: 80 }}>
            Beta
          </TooltipTrigger>
          <EditorTooltipContent>Second</EditorTooltipContent>
        </EditorTooltip>
      </EditorTooltipProvider>,
    );
    const alpha = page.getByRole('button', { name: 'Alpha' });
    await openTooltipOf(alpha);
    const box = tooltip().element().getBoundingClientRect();
    const y = box.top + box.height / 2;
    await glide({ x: 180, y: 22 }, { x: 180, y });
    expect(document.elementFromPoint(180, y)?.tagName).toBe('P');

    await mouse('hover', { x: 220, y });

    await expect.element(tooltip().filter({ hasText: 'Alpha' })).toBeVisible();
    expect(tooltip().filter({ hasText: 'Second' }).query()).toBeNull();
  });
});

describe("when a toolbar's tooltip opens", () => {
  it('waits 300 to 500 ms for the first, then opens the next at once', async () => {
    await mount();
    await mouse('hover', centreOf(page.getByText('Outside the editor').element()));
    await vi.waitFor(() => expect(tooltip().query()).toBeNull());
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    await mouse('hover', centreOf(bold().element()));
    vi.advanceTimersByTime(300);
    expect(tooltip().query()).toBeNull();
    vi.advanceTimersByTime(200);
    expect(tooltip().element().textContent).toBe('Bold');

    await mouse('hover', centreOf(italic().element()));
    expect(tooltip().filter({ hasText: 'Italic' }).query()).not.toBeNull();
  });

  it('opens at once under the keyboard', async () => {
    const editor = await mount();
    await userEvent.click(page.getByRole('textbox').getByRole('paragraph').nth(3));
    await vi.waitFor(() => expect(editor.isFocused()).toBe(true));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    await userEvent.tab({ shift: true });

    expect(tooltip().query()).not.toBeNull();
  });

  it('opens above its bar, away from the text, where there is room', async () => {
    await mount({ room: 80 });
    await openTooltipOf(italic(), 'Italic');

    await expect.element(tooltip()).toHaveAttribute('data-side', 'top');
  });

  it('opens below a bar that itself opens below the text, away from it', async () => {
    const editor = await mount({ withBubble: true, bare: true });
    await userEvent.tripleClick(page.getByRole('textbox').getByRole('paragraph').first());
    await vi.waitFor(() => expect(editor.getSelection().empty).toBe(false));
    const bar = page.getByRole('toolbar', { name: 'Selection formatting' });
    await expect.element(bar).toHaveAttribute('data-side', 'bottom');

    await openTooltipOf(bar.getByRole('button', { name: 'Bold', exact: true }), 'Bold');

    await expect.element(tooltip()).toHaveAttribute('data-side', 'bottom');
  });
});
