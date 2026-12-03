import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { Delta, DocJSON, IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { standardKit } from '../document/features/standard/index';
import { DocumentEditor } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
import { CHROME_COMMANDS } from './chrome-commands';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';

const source: ChromeSource = {
  slash: () => [],
  blockMenu: () => [],
  variables: () => [],
  value: () => null,
  problems: () => [],
};

interface Bridged {
  editor: IEditor;
  bridge: ContentBridge;
  /** Every snapshot the bridge sent, oldest first. */
  emitted: ContentSnapshot[];
  /** Runs the frames the bridge asked for since the last call, as the browser would before drawing. */
  frame(): void;
}

/** Starts a bridge on `editor` whose frames run only when the spec calls `frame`, and runs its first one. */
function bridgeOn(editor: IEditor): Bridged {
  const held: (() => void)[] = [];
  const emitted: ContentSnapshot[] = [];
  const bridge = createContentBridge(editor, {
    source,
    emit: (snapshot) => emitted.push(snapshot),
    frame: (callback) => held.push(callback),
  });
  const frame = () => {
    for (const callback of held.splice(0)) callback();
  };
  frame();
  return { editor, bridge, emitted, frame };
}

async function mountDocument(content: NodeJSON[]): Promise<Bridged> {
  let ready: IEditor | null = null;
  await render(
    <div className="style-nova p-12">
      <DocumentEditor
        chrome="host"
        features={[standardKit()]}
        content={{ type: 'doc', content }}
        onReady={(editor) => (ready = editor)}
      />
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return bridgeOn(editor);
}

async function mountEmail(): Promise<Bridged> {
  let ready: IEditor | null = null;
  const hello: EditorEmailBlock[] = [
    { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'Hello' } },
  ];
  await render(
    <div className="style-nova p-12">
      <EmailEditor
        chrome="host"
        profile={emailProfile({ variables: [] })}
        value={hello}
        label="Body"
        onReady={(editor) => (ready = editor)}
      />
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return bridgeOn(editor);
}

const paragraph = (text?: string): NodeJSON => ({
  type: 'paragraph',
  ...(text ? { content: [{ type: 'text', text }] } : {}),
});

/** The text of the document's first block. */
const firstText = (doc: DocJSON): string => doc.content?.[0]?.content?.map((child) => child.text ?? '').join('') ?? '';

/** Puts the caret in the document's text and lets the frames that sends run. */
async function caretIn(bridged: Bridged, text?: string): Promise<void> {
  const textbox = page.getByRole('textbox').first();
  await userEvent.click(text ? textbox.getByText(text) : textbox);
  await vi.waitFor(() => expect(bridged.editor.isFocused()).toBe(true));
  bridged.frame();
}

describe('createContentBridge', () => {
  it('sends one snapshot per frame however many transactions it holds', async () => {
    const bridged = await mountDocument([paragraph()]);
    await caretIn(bridged);
    const before = bridged.emitted.length;

    await userEvent.keyboard('abc');
    bridged.frame();

    expect(bridged.emitted.length - before).toBe(1);
    expect(firstText(bridged.emitted.at(-1)!.doc)).toBe('abc');
  });

  it('carries every delta of the frame', async () => {
    const bridged = await mountDocument([paragraph()]);
    await caretIn(bridged);
    const delivered: Delta[] = [];
    bridged.editor.onChange((delta) => delivered.push(delta));

    await userEvent.keyboard('abc');
    bridged.frame();

    expect(delivered.length).toBeGreaterThan(0);
    expect(bridged.emitted.at(-1)!.deltas).toEqual(delivered);

    await userEvent.keyboard('{ArrowLeft}');
    await vi.waitFor(() => expect(bridged.editor.getSelection().from).toBe(3));
    bridged.frame();
    expect(bridged.emitted.at(-1)!.deltas).toEqual([]);
  });

  it('reports what each chrome command can do at the caret', async () => {
    const bridged = await mountDocument([
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Title' }] },
      paragraph('Body'),
    ]);

    await caretIn(bridged, 'Title');
    expect(bridged.emitted.at(-1)!.can['setParagraphSize:lead']).toBe(false);

    await userEvent.click(page.getByRole('textbox').getByText('Body'));
    await vi.waitFor(() => expect(bridged.editor.getSelection().from).toBeGreaterThan(7));
    bridged.frame();
    expect(bridged.emitted.at(-1)!.can['setParagraphSize:lead']).toBe(true);
  });

  it.each([
    ['document', () => mountDocument([paragraph('Hello')])],
    ['email', mountEmail],
  ])('runs a command by name and reports the result, in the %s editor', async (_, mount) => {
    const bridged = await mount();
    await userEvent.dblClick(page.getByRole('textbox').first().getByText('Hello'));
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');
    bridged.frame();
    expect(bridged.emitted.at(-1)!.active['toggleMark:bold']).toBe(false);

    expect(bridged.bridge.run({ name: 'toggleMark', args: { name: 'bold' } })).toBe(true);
    bridged.frame();

    expect(bridged.emitted.at(-1)!.active['toggleMark:bold']).toBe(true);
  });

  it('answers false for a command the registry does not know', async () => {
    const { bridge } = await mountDocument([paragraph('Hello')]);

    expect(bridge.run({ name: 'noSuchCommand' })).toBe(false);
    expect(bridge.run({ name: 'toggleHeading', args: { level: 'one' } })).toBe(false);
  });

  it('undoes and redoes as commands', async () => {
    const bridged = await mountDocument([paragraph()]);
    await caretIn(bridged);
    expect(bridged.emitted.at(-1)!.can.undo).toBe(false);
    await userEvent.keyboard('abc');
    bridged.frame();
    expect(bridged.emitted.at(-1)!.can.undo).toBe(true);

    expect(bridged.bridge.run({ name: 'undo' })).toBe(true);
    bridged.frame();
    expect(firstText(bridged.emitted.at(-1)!.doc)).toBe('');
    expect(bridged.emitted.at(-1)!.can.redo).toBe(true);

    expect(bridged.bridge.run({ name: 'redo' })).toBe(true);
    bridged.frame();
    expect(firstText(bridged.emitted.at(-1)!.doc)).toBe('abc');
  });

  it('sends a snapshot as it starts, revision 1, and counts up from there', async () => {
    const { editor } = await mountDocument([paragraph('Hello')]);
    const held: (() => void)[] = [];
    const emitted: ContentSnapshot[] = [];
    const bridge = createContentBridge(editor, {
      source,
      emit: (snapshot) => emitted.push(snapshot),
      frame: (callback) => held.push(callback),
    });
    expect(emitted).toEqual([]);

    for (const callback of held.splice(0)) callback();
    expect(emitted.map((snapshot) => snapshot.revision)).toEqual([1]);
    expect(firstText(emitted[0].doc)).toBe('Hello');

    bridge.run({ name: 'selectAll' });
    for (const callback of held.splice(0)) callback();
    expect(emitted.map((snapshot) => snapshot.revision)).toEqual([1, 2]);
  });

  it('sends nothing once disposed, the frame it asked for included', async () => {
    const bridged = await mountDocument([paragraph('Hello')]);
    const sent = bridged.emitted.length;

    expect(bridged.bridge.run({ name: 'selectAll' })).toBe(true);
    bridged.bridge.dispose();
    bridged.frame();

    expect(bridged.emitted).toHaveLength(sent);
    expect(bridged.bridge.run({ name: 'selectAll' })).toBe(false);
  });

  it("asks each chrome command's can with arguments its command takes", async () => {
    const { editor } = await mountDocument([paragraph('Hello')]);

    for (const { name, args } of CHROME_COMMANDS) {
      expect(() => editor.run(name, args?.(editor)), name).not.toThrow();
    }
  });
});
