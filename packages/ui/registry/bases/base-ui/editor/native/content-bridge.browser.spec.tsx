import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { Delta, DocJSON, IEditor, NodeJSON } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { codeBlock, table, tableOfContents } from '../document/features/index';
import { link } from '../document/features/link/index';
import { standardKit } from '../document/features/standard/index';
import { DEFAULT_LAYOUT_WORDS } from '../document/layout/layout-words';
import { DocumentEditor, DocumentEditorContent, DocumentEditorSlashMenu } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
import type { ProfileEditorMessages } from '../profiles/messages';
import { CHROME_COMMANDS } from './chrome-commands';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';
import type { ChromeRequest } from './protocol';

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

/**
 * Starts a bridge on `editor` whose frames run only when the spec calls `frame`, and runs its first one; `messages`
 * are the words it names the toolbar's items in, and `from` what the editor holds besides its `IEditor`.
 */
function bridgeOn(editor: IEditor, messages?: Partial<ProfileEditorMessages>, from: ChromeSource = source): Bridged {
  const held: (() => void)[] = [];
  const emitted: ContentSnapshot[] = [];
  const bridge = createContentBridge(editor, {
    source: from,
    messages,
    emit: (snapshot) => emitted.push(snapshot),
    frame: (callback) => held.push(callback),
  });
  const frame = () => {
    for (const callback of held.splice(0)) callback();
  };
  frame();
  return { editor, bridge, emitted, frame };
}

async function mountDocument(
  content: NodeJSON[],
  messages?: Partial<ProfileEditorMessages>,
  features = [standardKit()],
): Promise<Bridged> {
  let ready: IEditor | null = null;
  await render(
    <div className="style-nova p-12">
      <DocumentEditor
        chrome="host"
        features={features}
        content={{ type: 'doc', content }}
        onReady={(editor) => (ready = editor)}
      />
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return bridgeOn(editor, messages);
}

/** The features the slash menu's cases offer, whose items a query such as `tab` filters to a few. */
const SLASH_FEATURES = () => [standardKit(), table(), tableOfContents(), codeBlock()];

/**
 * Mounts a Document Editor of `features` that asks a host for its slash menu, on one empty paragraph, and starts a
 * bridge on it with the source the editor hands; `requests` holds what it asked the host for.
 */
async function mountAskingDocument(
  features = SLASH_FEATURES(),
): Promise<Bridged & { requests: ChromeRequest[]; source: ChromeSource }> {
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  const requests: ChromeRequest[] = [];
  await render(
    <div className="style-nova p-12">
      <DocumentEditor
        chrome="host"
        features={features}
        content={{ type: 'doc', content: [paragraph()] }}
        onReady={(editor) => (ready = editor)}
        onChromeSource={(given) => (handed = given)}
        onChromeRequest={(request) => requests.push(request)}
      />
    </div>,
  );
  const [editor, given] = await vi.waitFor(() => {
    if (!ready || !handed) throw new Error('the editor is not ready');
    return [ready, handed] as const;
  });
  return { ...bridgeOn(editor, undefined, given), requests, source: given };
}

/** The ids of the slash menu's items the content last sent. */
const slashIdsOf = (bridged: Bridged): string[] => bridged.emitted.at(-1)!.slashItems.map(({ id }) => id);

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

  it.each([
    ['setPresetQuery', { query: 'hero' }],
    ['insertPreset', { id: 'hero', level: 'top' }],
  ])('answers false to the bridge command %s until its panel is wired', async (name, args) => {
    const { bridge } = await mountDocument([paragraph('Hello')]);

    expect(bridge.run({ name, args })).toBe(false);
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

  it('reports the focus as the content takes it and loses it', async () => {
    const bridged = await mountDocument([paragraph('Hello')]);
    const outside = document.createElement('button');
    outside.textContent = 'Outside';
    document.body.append(outside);
    expect(bridged.emitted.at(-1)!.focused).toBe(false);

    await caretIn(bridged, 'Hello');
    expect(bridged.emitted.at(-1)!.focused).toBe(true);

    await userEvent.click(page.elementLocator(outside));
    await vi.waitFor(() => expect(bridged.editor.isFocused()).toBe(false));
    bridged.frame();
    expect(bridged.emitted.at(-1)!.focused).toBe(false);
    outside.remove();
  });

  it('lists the toolbar a phone shows: the marks, align, colour, link, block type, undo, redo and the slash key', async () => {
    const bridged = await mountDocument([paragraph('Hello')]);

    expect(bridged.emitted.at(-1)!.toolbarItems.map(({ id, label }) => [id, label])).toEqual([
      ['bold', 'Bold'],
      ['italic', 'Italic'],
      ['underline', 'Underline'],
      ['strike', 'Strikethrough'],
      ['code', 'Inline code'],
      ['highlight', 'Highlight'],
      ['align', 'Text alignment'],
      ['color', 'Text color'],
      ['link', 'Link'],
      ['block-type', 'Block type'],
      ['undo', 'Undo'],
      ['redo', 'Redo'],
      ['slash', 'Insert'],
    ]);
    const groups = bridged.emitted
      .at(-1)!
      .toolbarItems.filter((item) => item.separatorBefore)
      .map(({ id }) => id);
    expect(groups).toEqual(['align', 'undo', 'slash']);
  });

  it("names the toolbar's items in the words of the messages it is given", async () => {
    const bridged = await mountDocument([paragraph('Hello')], {
      bold: 'Gras',
      underline: 'Souligner',
      strikethrough: 'Barrer',
      inlineCode: 'Code en ligne',
      highlight: 'Surligner',
      undo: 'Annuler',
      layout: { ...DEFAULT_LAYOUT_WORDS, textColor: 'Couleur' },
    });
    const labels = new Map(bridged.emitted.at(-1)!.toolbarItems.map(({ id, label }) => [id, label]));

    expect(['bold', 'underline', 'strike', 'code', 'highlight', 'undo', 'color'].map((id) => labels.get(id))).toEqual([
      'Gras',
      'Souligner',
      'Barrer',
      'Code en ligne',
      'Surligner',
      'Annuler',
      'Couleur',
    ]);
  });

  it("reports a toolbar item's command as it stands at the caret", async () => {
    const bridged = await mountDocument([paragraph('Hello')]);
    const item = (id: string) => bridged.emitted.at(-1)!.toolbarItems.find((entry) => entry.id === id);
    expect(item('undo')).toMatchObject({ can: false });

    await userEvent.dblClick(page.getByRole('textbox').getByText('Hello'));
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');
    bridged.bridge.run({ name: 'toggleMark', args: { name: 'bold' } });
    bridged.frame();

    expect(item('bold')).toMatchObject({ can: true, active: true });
    expect(item('italic')).toMatchObject({ active: false });
    expect(item('undo')).toMatchObject({ can: true });
    expect(item('slash')).toMatchObject({ can: true });
  });

  it('reports the address of the link at the caret, and none past it', async () => {
    const bridged = await mountDocument(
      [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Docs', marks: [{ type: 'link', attrs: { href: 'https://docs.example.test' } }] },
            { type: 'text', text: ' and more' },
          ],
        },
      ],
      undefined,
      [standardKit(), link()],
    );

    await caretIn(bridged, 'Docs');
    expect(bridged.emitted.at(-1)!.link).toEqual({ href: 'https://docs.example.test' });

    await userEvent.click(page.getByRole('textbox').getByText('and more'));
    await vi.waitFor(() => expect(bridged.editor.getSelection().from).toBeGreaterThan(6));
    bridged.frame();
    expect(bridged.emitted.at(-1)!.link).toEqual({ href: null });
  });

  it('reports the text colour and background at the caret by token', async () => {
    const bridged = await mountDocument([paragraph('Hello')]);
    await userEvent.dblClick(page.getByRole('textbox').getByText('Hello'));
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');
    bridged.frame();
    expect(bridged.emitted.at(-1)!.active).toMatchObject({ 'textColor:default': true, 'textColor:red': false });

    bridged.bridge.run({ name: 'setTextColor', args: { token: 'red' } });
    bridged.bridge.run({ name: 'setTextBackground', args: { token: 'blue' } });
    bridged.frame();

    expect(bridged.emitted.at(-1)!.active).toMatchObject({
      'textColor:red': true,
      'textColor:default': false,
      'textBackground:blue': true,
      'textBackground:red': false,
    });
    expect(bridged.emitted.at(-1)!.can['textColor:green']).toBe(true);
  });

  it('changes and removes the whole link a bare caret is in', async () => {
    const bridged = await mountDocument(
      [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Read the docs',
              marks: [{ type: 'link', attrs: { href: 'https://docs.example.test' } }],
            },
            { type: 'text', text: ' today' },
          ],
        },
      ],
      undefined,
      [standardKit(), link()],
    );
    const textbox = page.getByRole('textbox');
    await caretIn(bridged, 'Read the docs');
    expect(bridged.editor.getSelection().empty).toBe(true);

    expect(bridged.bridge.run({ name: 'setLink', args: { href: 'https://next.example.test' } })).toBe(true);
    await expect
      .element(textbox.getByRole('link', { name: 'Read the docs' }))
      .toHaveAttribute('href', 'https://next.example.test');

    expect(bridged.bridge.run({ name: 'unsetLink' })).toBe(true);
    await expect.element(textbox.getByRole('link')).not.toBeInTheDocument();
    await expect.element(textbox.getByText('Read the docs today')).toBeInTheDocument();
  });
  it('lists the slash items the features offer, filtered as the web filters', async () => {
    let titled: ChromeSource | null = null;
    const host = await render(
      <div className="style-nova p-12">
        <DocumentEditor
          chrome="host"
          features={SLASH_FEATURES()}
          onChromeRequest={() => undefined}
          onChromeSource={(given) => (titled = given)}
        />
      </div>,
    );
    const items = await vi.waitFor(() => {
      if (!titled) throw new Error('the editor is not ready');
      return titled.slash();
    });
    await host.unmount();
    const web = await render(
      <div className="style-nova p-12">
        <DocumentEditor features={SLASH_FEATURES()} content={{ type: 'doc', content: [paragraph()] }}>
          <DocumentEditorContent />
          <DocumentEditorSlashMenu />
        </DocumentEditor>
      </div>,
    );
    await userEvent.click(page.getByRole('textbox'));
    await userEvent.keyboard('/tab');
    const options = page.getByTestId('document-editor-slash-menu').getByRole('option');
    await expect.element(options.first()).toBeVisible();
    const shown = options
      .elements()
      .map((option) => option.querySelector('[data-slot=item-title]')?.textContent)
      .map((title) => items.find((item) => item.title === title)?.id);
    await web.unmount();

    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/tab');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: 'tab' }));
    bridged.frame();

    expect(shown.length).toBeGreaterThan(1);
    expect(slashIdsOf(bridged)).toEqual(shown);
  });

  it('inserts a slash item by id and removes the typed query', async () => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/quo');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: 'quo' }));

    expect(bridged.bridge.run({ name: 'insertSlashItem', args: { id: 'blockquote' } })).toBe(true);
    bridged.frame();

    const doc = bridged.emitted.at(-1)!.doc;
    expect(doc.content?.[0]?.type).toBe('blockquote');
    expect(JSON.stringify(doc)).not.toContain('/quo');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toEqual({ type: 'slash-closed' }));
  });

  it('closes its slash menu as the host dismisses it, and keeps it closed while its query is typed on', async () => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/he');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: 'he' }));
    bridged.frame();
    expect(slashIdsOf(bridged)).toContain('h1');
    expect(slashIdsOf(bridged)).not.toContain('divider');
    const asked = bridged.requests.length;

    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'slash' } })).toBe(true);
    await userEvent.keyboard('a');
    await vi.waitFor(() => expect(firstText(bridged.editor.getJSON())).toBe('/hea'));

    expect(bridged.requests).toHaveLength(asked);
    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'slash' } })).toBe(false);
  });

  it('ignores a dismiss that arrives after it sent slash-closed', async () => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: '' }));
    await userEvent.keyboard('{Backspace}');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toEqual({ type: 'slash-closed' }));

    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'slash' } })).toBe(false);
    await userEvent.keyboard('/');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: '' }));
  });

  it.each([
    ['no arguments', undefined],
    ['an id that is no string', { id: 7 }],
    ['an id beside another field', { id: 'blockquote', at: 1 }],
    ['a bare id', 'blockquote'],
    ['a list', ['blockquote']],
    ['an id no feature offers', { id: 'no-such-item' }],
  ])('refuses to insert a slash item given %s', async (_, args) => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/quo');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: 'quo' }));

    expect(bridged.bridge.run({ name: 'insertSlashItem', args })).toBe(false);
    expect(firstText(bridged.editor.getJSON())).toBe('/quo');
  });

  it.each([
    ['no arguments', undefined],
    ['a type that is no string', { type: 1 }],
  ])('refuses to dismiss a request given %s', async (_, args) => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: '' }));

    expect(bridged.bridge.run({ name: 'dismissRequest', args })).toBe(false);
    expect(bridged.bridge.run({ name: 'dismissRequest', args: { type: 'slash' } })).toBe(true);
  });
  it('sends no slash items while no slash menu is open, and every item that can run once the host opens one', async () => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    expect(slashIdsOf(bridged)).toEqual([]);

    expect(bridged.bridge.run({ name: 'setSlashQuery', args: { query: '' } })).toBe(true);
    bridged.frame();
    expect(slashIdsOf(bridged)).toEqual(expect.arrayContaining(['h1', 'blockquote', 'table']));

    expect(bridged.bridge.run({ name: 'setSlashQuery', args: { query: null } })).toBe(true);
    bridged.frame();
    expect(slashIdsOf(bridged)).toEqual([]);
  });

  it.each([
    ['no arguments', undefined],
    ['a query that is no string', { query: 1 }],
    ['a query beside another field', { query: '', at: 1 }],
  ])('refuses to set the slash query given %s', async (_, args) => {
    const bridged = await mountAskingDocument();

    expect(bridged.bridge.run({ name: 'setSlashQuery', args })).toBe(false);
    bridged.frame();
    expect(slashIdsOf(bridged)).toEqual([]);
  });

  it("keeps a /query the author dismissed when the host's own menu inserts an item", async () => {
    const bridged = await mountAskingDocument();
    await caretIn(bridged);
    await userEvent.keyboard('/foo');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toMatchObject({ type: 'slash', query: 'foo' }));
    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(bridged.requests.at(-1)).toEqual({ type: 'slash-closed' }));

    expect(bridged.bridge.run({ name: 'insertSlashItem', args: { id: 'blockquote' } })).toBe(true);
    bridged.frame();

    const doc = bridged.emitted.at(-1)!.doc;
    expect(doc.content?.[0]?.type).toBe('blockquote');
    expect(JSON.stringify(doc)).toContain('/foo');
  });
});
