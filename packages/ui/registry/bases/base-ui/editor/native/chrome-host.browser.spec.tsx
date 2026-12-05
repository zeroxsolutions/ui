import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { z } from 'zod';
import type { EditorFeature, NodeCodec } from '@zeroxsolutions/editor-core/document/core/index';
import { smsProfile } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { hello, mountDocument, mountEmail, profile } from '../../../../../test/chrome-host.testing';
import { standardKit } from '../document/features/standard/index';
import { DocumentEditor } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
import { SmsEditor } from '../profiles/sms/sms-editor';
import { useChromeHost } from './chrome-host';
import type { ChromeSource } from './chrome-source';
import type { ChromeRequest } from './protocol';
import { blockRectOf } from './request-rect';

/** A block whose node view asks the host for a panel when pressed, as the image's and the button's will. */
function Asker(): ReactNode {
  const { chrome, request } = useChromeHost();
  return (
    <button
      type="button"
      contentEditable={false}
      onClick={() => request?.({ type: 'slash', query: chrome, rect: { x: 0, y: 0, width: 1, height: 1 } })}
    >
      Ask the host
    </button>
  );
}

const askerCodec: NodeCodec = {
  node: 'asker',
  toEmailBlock: (node) => ({
    id: (node.attrs?.id as string | null) ?? null,
    key: (node.attrs?.key as string | null) ?? '',
    type: 'asker',
    attributes: {},
    content: {},
  }),
  fromEmailBlock: (block) =>
    block.type === 'asker' ? { type: 'asker', attrs: { id: block.id, key: block.key } } : null,
};

const asker: EditorFeature = {
  id: 'asker',
  nodes: [
    {
      name: 'asker',
      group: 'block',
      atom: true,
      attrs: z.object({ id: z.string().nullable().default(null), key: z.string().nullable().default(null) }),
      render: () => <Asker />,
    },
  ],
  codecs: [askerCodec],
};

describe('an editor whose chrome a host draws', () => {
  it('draws no toolbar, bubble menu or block menu with chrome host', async () => {
    await mountEmail('host');
    await expect.element(page.getByRole('textbox', { name: 'Body' })).toBeVisible();

    // On the word: past it, Chromium sometimes leaves a caret, over which no bubble menu is drawn anyway.
    await userEvent.dblClick(page.getByRole('textbox', { name: 'Body' }).getByText('Hello'), {
      position: { x: 8, y: 12 },
    });
    await expect.poll(() => getSelection()?.toString()).toBe('Hello');
    await userEvent.keyboard('{Control>}/{/Control}');

    await expect.element(page.getByRole('toolbar')).not.toBeInTheDocument();
    await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
    await expect.element(page.getByRole('tab', { name: 'Preview' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Insert block below' })).not.toBeInTheDocument();
  });

  it('still draws every web chrome with chrome web', async () => {
    await mountEmail('web');

    await expect.element(page.getByRole('toolbar')).toBeVisible();
    await expect.element(page.getByRole('tab', { name: 'Preview' })).toBeVisible();
  });

  it("reads a block's rect where the content draws it", async () => {
    const { editor } = await mountDocument();
    const line = page.getByText('Hello').element() as HTMLElement;

    const drawn = line.getBoundingClientRect();
    expect(blockRectOf(editor, 0)).toEqual({ x: drawn.x, y: drawn.y, width: drawn.width, height: drawn.height });
  });

  it('a node view inside a host-mode email editor reaches the host', async () => {
    const requests: ChromeRequest[] = [];
    await render(
      <div className="style-nova p-12">
        <EmailEditor
          chrome="host"
          profile={profile}
          features={[asker]}
          value={[{ id: 'a1', key: 'a1', type: 'asker', attributes: {}, content: {} }, ...hello]}
          label="Body"
          onChromeRequest={(request) => requests.push(request)}
        />
      </div>,
    );

    await userEvent.click(page.getByRole('button', { name: 'Ask the host' }));

    await vi.waitFor(() => expect(requests).toContainEqual(expect.objectContaining({ type: 'slash', query: 'host' })));
  });

  it.each(['email', 'sms', 'document'])('hands the host what the %s editor offers once it is ready', async (kind) => {
    let handed: ChromeSource | null = null;
    const onChromeSource = (source: ChromeSource) => (handed = source);
    await render(
      <div className="style-nova p-12">
        {kind === 'email' ? (
          <EmailEditor chrome="host" profile={profile} value={hello} label="Body" onChromeSource={onChromeSource} />
        ) : kind === 'sms' ? (
          <SmsEditor
            chrome="host"
            profile={smsProfile({ variables: [{ name: 'name', type: 'string', label: 'Name' }] })}
            value="Hello"
            label="Body"
            onChromeSource={onChromeSource}
          />
        ) : (
          <DocumentEditor chrome="host" features={[standardKit()]} onChromeSource={onChromeSource} />
        )}
      </div>,
    );

    const source = await vi.waitFor(() => {
      if (!handed) throw new Error('no source was handed');
      return handed as ChromeSource;
    });
    expect(source.slash().length).toBeGreaterThan(0);
    expect(source.value()).toEqual(
      kind === 'email'
        ? [expect.objectContaining({ id: 'p1', content: { text: 'Hello' } })]
        : kind === 'sms'
          ? 'Hello'
          : null,
    );
  });
});
