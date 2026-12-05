import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { EmailEditor } from '../profiles/email/email-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentSnapshot } from './content-bridge';
import type { ChromeRequest } from './protocol';

/** A line of text, then an image with no address yet. */
const WITH_IMAGE: EditorEmailBlock[] = [
  { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'Hello' } },
  { id: 'i1', key: 'i1', type: 'image', attributes: {}, content: { src: '', alt: '' } },
];

/** A hero with no image yet. */
const WITH_HERO: EditorEmailBlock[] = [
  {
    id: 'h1',
    key: 'h1',
    type: 'hero',
    attributes: { align: 'left' },
    content: { image: '', alt: 'Parcel', heading: 'Shipped', text: '', buttonLabel: '', buttonHref: '' },
  },
];

/** Social links with one icon whose address is not set yet, then a legal footer. */
const WITH_ITEMS_AND_FOOTER: EditorEmailBlock[] = [
  {
    id: 's1',
    key: 's1',
    type: 'socialLinks',
    attributes: { align: 'left', size: 'medium' },
    content: { links: [{ label: 'Instagram', icon: '', href: '' }] },
  },
  {
    id: 'f1',
    key: 'f1',
    type: 'legalFooter',
    attributes: { align: 'left' },
    content: { reason: 'You signed up', address: '1 Main St', unsubscribe: '', unsubscribeLabel: '' },
  },
];

/** An email holding `value` that asks a host for its chrome, with a bridge whose frames the spec runs. */
async function mountBridgedEmail(value: EditorEmailBlock[] = WITH_IMAGE): Promise<{
  editor: IEditor;
  requests: ChromeRequest[];
  run(name: string, args?: unknown): boolean;
  /** Runs the frames the bridge asked for, and answers the snapshot it last sent. */
  frame(): ContentSnapshot;
  changes: EditorEmailBlock[][];
}> {
  const requests: ChromeRequest[] = [];
  const changes: EditorEmailBlock[][] = [];
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  await render(
    <div className="style-nova p-12">
      <EmailEditor
        chrome="host"
        profile={emailProfile({ variables: [] })}
        value={value}
        label="Body"
        onChange={(blocks) => changes.push(blocks)}
        onChromeRequest={(request) => requests.push(request)}
        onChromeSource={(given) => (handed = given)}
        onReady={(editor) => (ready = editor)}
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
  const frame = () => {
    for (const callback of held.splice(0)) callback();
    return emitted.at(-1)!;
  };
  // The host's JSON is untrusted, so a spec hands the bridge any shape it likes.
  const run = (name: string, args?: unknown) => bridge.run({ name, args: args as never });
  return { editor, requests, run, frame, changes };
}

describe('an editor whose chrome a host draws', () => {
  it("asks the host for an address field's value", async () => {
    const { requests, run, frame, changes } = await mountBridgedEmail();

    await userEvent.click(page.getByRole('button', { name: 'Edit' }));

    await vi.waitFor(() =>
      expect(requests.filter((request) => request.type === 'address')).toEqual([
        {
          type: 'address',
          pos: 7,
          slot: 'src',
          value: '',
          rect: { x: expect.any(Number), y: expect.any(Number), width: expect.any(Number), height: expect.any(Number) },
        },
      ]),
    );
    // The web's popover is not drawn for a host.
    expect(document.querySelector('[data-slot=upload-tabs]')).toBeNull();
    expect(frame().address).toEqual({ value: '', problems: [], disabledReason: null, upload: false });

    expect(run('setAddressDraft', { value: 'http://cdn.example.test/a.png' })).toBe(true);
    expect(frame().address?.problems).toEqual(['The image must load from https:// or a link variable']);
    expect(run('applyAddress', { value: 'http://cdn.example.test/a.png' })).toBe(false);

    expect(run('applyAddress', { value: '  https://cdn.example.test/a.png ' })).toBe(true);
    await vi.waitFor(() =>
      expect(changes.at(-1)?.find((block) => block.type === 'image')?.content).toMatchObject({
        src: 'https://cdn.example.test/a.png',
      }),
    );
    expect(frame().address).toBeNull();
  });

  it('refuses malformed address commands', async () => {
    const { run, frame } = await mountBridgedEmail();
    expect(run('setAddressDraft', { value: 'https://a.test/x.png' })).toBe(false);

    await userEvent.click(page.getByRole('button', { name: 'Edit' }));
    await vi.waitFor(() => expect(frame().address).not.toBeNull());

    for (const args of [undefined, null, 'x', { value: 1 }, { value: 'x', extra: true }, []]) {
      expect(run('setAddressDraft', args)).toBe(false);
      expect(run('applyAddress', args)).toBe(false);
    }
    expect(run('applyAddress', { value: '   ' })).toBe(false);
    expect(run('uploadAddress', { value: 'x' })).toBe(false);
    expect(run('dismissRequest', { type: 'address' })).toBe(true);
    expect(frame().address).toBeNull();
    expect(run('applyAddress', { value: 'https://a.test/x.png' })).toBe(false);
  });

  it("asks the host for a hero image's address, refusing one the email cannot load", async () => {
    const { requests, run, frame, changes } = await mountBridgedEmail(WITH_HERO);

    await userEvent.click(page.getByRole('button', { name: 'Image' }));

    await vi.waitFor(() =>
      expect(requests.filter((request) => request.type === 'address')).toMatchObject([
        { type: 'address', slot: 'image', value: '' },
      ]),
    );
    run('setAddressDraft', { value: 'http://cdn.example.test/a.png' });
    expect(frame().address?.problems).toEqual(['The image must load from https:// or a link variable']);

    expect(run('applyAddress', { value: 'https://cdn.example.test/a.png' })).toBe(true);
    await vi.waitFor(() =>
      expect(changes.at(-1)?.[0].content).toMatchObject({ image: 'https://cdn.example.test/a.png' }),
    );
  });

  it.each([
    {
      field: "a social link's icon",
      open: ['Instagram', 'Icon'],
      slot: 'links.0.icon',
      refused: 'http://cdn.example.test/i.png',
      problem: 'The image must load from https:// or a link variable',
      address: 'https://cdn.example.test/i.png',
      written: { links: [{ label: 'Instagram', icon: 'https://cdn.example.test/i.png', href: '' }] },
    },
    {
      field: "a social link's link",
      open: ['Instagram', 'Link'],
      slot: 'links.0.href',
      refused: 'ftp://example.test',
      problem: 'This link must start with https://, http://, mailto: or a link variable',
      address: 'https://example.test/ig',
      written: { links: [{ label: 'Instagram', icon: '', href: 'https://example.test/ig' }] },
    },
    {
      field: "a legal footer's unsubscribe link",
      open: ['Unsubscribe link'],
      slot: 'unsubscribe',
      refused: 'ftp://example.test',
      problem: 'This link must start with https://, http://, mailto: or a link variable',
      address: 'https://example.test/unsubscribe',
      written: { unsubscribe: 'https://example.test/unsubscribe' },
    },
  ])('asks the host for $field, refusing an address the email cannot send', async (row) => {
    const { requests, run, frame, changes } = await mountBridgedEmail(WITH_ITEMS_AND_FOOTER);

    for (const name of row.open) await userEvent.click(page.getByRole('button', { name, exact: true }));

    await vi.waitFor(() =>
      expect(requests.filter((request) => request.type === 'address')).toMatchObject([
        { type: 'address', slot: row.slot, value: '' },
      ]),
    );
    run('setAddressDraft', { value: row.refused });
    expect(frame().address?.problems).toEqual([row.problem]);
    expect(run('applyAddress', { value: row.refused })).toBe(false);

    expect(run('applyAddress', { value: row.address })).toBe(true);
    await vi.waitFor(() =>
      expect(
        changes.at(-1)?.find((block) => block.id === (row.slot === 'unsubscribe' ? 'f1' : 's1'))?.content,
      ).toMatchObject(row.written),
    );
  });
});
