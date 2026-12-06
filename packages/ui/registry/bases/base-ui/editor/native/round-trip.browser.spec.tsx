import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import type { DocJSON, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, smsProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { caretAfter } from '../../../../../test/chrome-host.testing';
import { standardKit } from '../document/features/standard/index';
import { table } from '../document/features/table/index';
import { DocumentEditor } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
import { SmsEditor } from '../profiles/sms/sms-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentSnapshot } from './content-bridge';
import type { EditorChrome } from './protocol';

/** Which editor a case writes in, and the value it opens with. */
type Kind = 'document' | 'email' | 'sms';

/** What a host or the web keeps of each editor: a document's JSON, an email's blocks or an SMS's body. */
type Saved = DocJSON | EditorEmailBlock[] | string;

const DOCUMENT: DocJSON = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Title' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Hello ' },
        { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
      ],
    },
    {
      type: 'bulletList',
      content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one' }] }] }],
    },
  ],
};

const EMAIL: EditorEmailBlock[] = [
  { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'Hello {{first_name}}' } },
  { id: 'i1', key: 'i1', type: 'image', attributes: {}, content: { src: 'https://cdn.example.test/a.png', alt: 'A' } },
];

const SMS = 'Hello {{first_name}}, your code';

const VARIABLES = [{ name: 'first_name', label: 'First name', type: 'string' as const }];

const OPENING: Record<Kind, Saved> = { document: DOCUMENT, email: EMAIL, sms: SMS };

/** The text a case types after, in the opening value of each kind. */
const TYPED_AFTER: Record<Kind, string> = { document: 'Hello', email: 'Hello', sms: 'Hello' };

interface Mounted {
  editor: IEditor;
  /** What the editor saves now: as a host reads it from a snapshot, or as the web hands it to `onChange`. */
  saved(): Saved;
  unmount(): Promise<void>;
}

/** Mounts the `kind` editor on `value`, drawing its chrome as `chrome` says. */
async function mount(kind: Kind, chrome: EditorChrome, value: Saved): Promise<Mounted> {
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  let reported: Saved = value;
  const host = {
    chrome,
    onReady: (editor: IEditor) => (ready = editor),
    onChromeSource: (given: ChromeSource) => (handed = given),
  };
  const screen = await render(
    <div className="style-nova p-12">
      {kind === 'document' && (
        <DocumentEditor {...host} features={[standardKit(), table()]} content={value as DocJSON} />
      )}
      {kind === 'email' && (
        <EmailEditor
          {...host}
          profile={emailProfile({ variables: VARIABLES })}
          value={value as EditorEmailBlock[]}
          label="Body"
          onChange={(blocks) => (reported = blocks)}
        />
      )}
      {kind === 'sms' && (
        <SmsEditor
          {...host}
          profile={smsProfile({ variables: VARIABLES })}
          value={value as string}
          label="Body"
          onChange={(body) => (reported = body)}
        />
      )}
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready || (chrome === 'host' && !handed)) throw new Error('the editor is not ready');
    return ready;
  });
  let saved: () => Saved = () => (kind === 'document' ? editor.getJSON() : reported);
  if (chrome === 'host') {
    const held: (() => void)[] = [];
    const emitted: ContentSnapshot[] = [];
    createContentBridge(editor, {
      source: handed!,
      emit: (snapshot) => emitted.push(snapshot),
      frame: (callback) => held.push(callback),
    });
    saved = () => {
      for (const callback of held.splice(0)) callback();
      const last = emitted.at(-1)!;
      return kind === 'document' ? last.doc : kind === 'email' ? last.blocks! : last.body!;
    };
  }
  return { editor, saved, unmount: () => screen.unmount() };
}

/** Types on after the opening value's line, as an author edits it, and waits until the edit is saved. */
async function edit(kind: Kind, mounted: Mounted): Promise<Saved> {
  await caretAfter(TYPED_AFTER[kind]);
  await userEvent.keyboard(' there');
  return vi.waitFor(() => {
    const saved = mounted.saved();
    expect(JSON.stringify(saved)).toContain(' there');
    return saved;
  });
}

/** `value` as it crosses the WebView: written as JSON and read back. */
const crossed = <Value,>(value: Value): Value => JSON.parse(JSON.stringify(value)) as Value;

/** `doc` without the text each email block records it opened with, which an edit leaves behind on purpose. */
function withoutOpenedText(doc: DocJSON): unknown {
  return JSON.parse(JSON.stringify(doc), (key, value: unknown) => (key === 'source' ? undefined : value));
}

/** The document the editor of `kind` drawn as `chrome` opens `saved` as, and what it saves before any edit. */
async function openedAs(kind: Kind, chrome: EditorChrome, saved: Saved): Promise<{ doc: DocJSON; saved: Saved }> {
  const opened = await mount(kind, chrome, saved);
  const read = { doc: opened.editor.getJSON(), saved: opened.saved() };
  await opened.unmount();
  return read;
}

describe('a value saved on one side opens on the other', () => {
  it.each(['document', 'email', 'sms'] as const)(
    'a %s written in host mode opens unchanged in the web editor',
    async (kind) => {
      const written = await mount(kind, 'host', OPENING[kind]);
      const saved = crossed(await edit(kind, written));
      const doc = written.editor.getJSON();
      await written.unmount();

      const web = await openedAs(kind, 'web', saved);

      expect(withoutOpenedText(web.doc)).toEqual(withoutOpenedText(doc));
    },
  );

  it.each(['document', 'email', 'sms'] as const)(
    'a %s written on the web opens unchanged in host mode',
    async (kind) => {
      const written = await mount(kind, 'web', OPENING[kind]);
      const saved = crossed(await edit(kind, written));
      const doc = written.editor.getJSON();
      await written.unmount();

      const host = await openedAs(kind, 'host', saved);

      expect(withoutOpenedText(host.doc)).toEqual(withoutOpenedText(doc));
      expect(crossed(host.saved)).toEqual(saved);
    },
  );
});
