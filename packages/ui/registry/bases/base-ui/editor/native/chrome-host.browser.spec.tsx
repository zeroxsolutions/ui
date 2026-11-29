import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, smsProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import { createEmailRenderer, type EmailTheme } from '@zeroxsolutions/editor-core/template/email/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { standardKit } from '../document/features/standard/index';
import { DocumentEditor } from '../document/react/document-editor';
import { EmailEditor } from '../profiles/email/email-editor';
import { SmsEditor } from '../profiles/sms/sms-editor';
import type { ChromeRequest, EditorChrome } from './protocol';
import { blockRectOf } from './request-rect';

const theme: EmailTheme = {
  colors: {
    background: '#FFFFFF',
    foreground: '#09090B',
    primary: '#007A55',
    primaryForeground: '#ECFDF5',
    muted: '#F4F4F5',
    mutedForeground: '#63636D',
    border: '#E4E4E7',
  },
  radius: 10,
  font: { family: 'Inter', fallback: 'Arial, Helvetica, sans-serif' },
};

const layoutProps = {
  logo: { url: 'https://cdn.example.test/logo@2x.png', alt: 'Example', width: 120 },
  footer: ['Example Company Limited.'],
};

const hello: EditorEmailBlock[] = [
  { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'Hello' } },
];

interface Mounted {
  editor: IEditor;
  requests: ChromeRequest[];
}

const renderer = createEmailRenderer({ theme });
const profile = emailProfile({ variables: [] });

/** Mounts the email editor with a preview, which the web draws under a Preview tab. */
async function mountEmail(
  chrome: EditorChrome,
): Promise<Mounted & { reload(readOnly: boolean): Promise<void>; unmount(): Promise<void> }> {
  const requests: ChromeRequest[] = [];
  let ready: IEditor | null = null;
  const drawn = (readOnly: boolean) => (
    <div className="style-nova p-12">
      <EmailEditor
        chrome={chrome}
        readOnly={readOnly}
        profile={profile}
        value={hello}
        label="Body"
        renderer={renderer}
        previewInput={{ subject: 'Hello', preheader: null, locale: 'en', layoutProps }}
        onChromeRequest={(request) => requests.push(request)}
        onReady={(editor) => (ready = editor)}
      />
    </div>
  );
  const screen = await render(drawn(false));
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return {
    editor,
    requests,
    reload: async (readOnly) => {
      await screen.rerender(drawn(readOnly));
    },
    unmount: async () => {
      await screen.unmount();
    },
  };
}

async function mountSms(): Promise<Mounted> {
  const requests: ChromeRequest[] = [];
  let ready: IEditor | null = null;
  await render(
    <div className="style-nova p-12">
      <SmsEditor
        chrome="host"
        profile={smsProfile({ variables: [] })}
        value="Hello"
        label="Body"
        onChromeRequest={(request) => requests.push(request)}
        onReady={(editor) => (ready = editor)}
      />
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return { editor, requests };
}

async function mountDocument(): Promise<Mounted> {
  const requests: ChromeRequest[] = [];
  let ready: IEditor | null = null;
  await render(
    <div className="style-nova p-12">
      <DocumentEditor
        chrome="host"
        features={[standardKit()]}
        content={{ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }] }}
        onChromeRequest={(request) => requests.push(request)}
        onReady={(editor) => (ready = editor)}
      />
    </div>,
  );
  const editor = await vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
  return { editor, requests };
}

/** Clicks past the end of the paragraph reading `text`, where a person puts the caret to type on. */
async function caretAfter(text: string): Promise<void> {
  const line = await vi.waitFor(() => {
    const found = [...document.querySelectorAll<HTMLElement>('[contenteditable=true] p')].find((element) =>
      element.textContent?.includes(text),
    );
    if (!found) throw new Error(`no line holds "${text}"`);
    return found;
  });
  const { width, height } = line.getBoundingClientRect();
  await userEvent.click(line, { position: { x: width - 1, y: height - 1 } });
}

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

  it.each([
    ['email', mountEmail.bind(null, 'host')],
    ['sms', mountSms],
    ['document', mountDocument],
  ])('asks the host for the slash menu as the author types, in the %s editor', async (_, mount) => {
    const { requests } = await mount();
    await caretAfter('Hello');

    await userEvent.keyboard(' /he');
    await vi.waitFor(() => expect(requests.at(-1)).toMatchObject({ type: 'slash', query: 'he' }));
    await userEvent.keyboard('{Escape}');

    await vi.waitFor(() => expect(requests.at(-1)).toEqual({ type: 'slash-closed' }));
    expect(requests.map((request) => (request.type === 'slash' ? `slash '${request.query}'` : request.type))).toEqual([
      "slash ''",
      "slash 'h'",
      "slash 'he'",
      'slash-closed',
    ]);
    for (const request of requests) {
      if (request.type === 'slash') expect(request.rect).toEqual(expect.objectContaining({ x: expect.any(Number) }));
    }
    await expect.element(page.getByTestId('slash-menu')).not.toBeInTheDocument();
  });

  it.each([
    ['turns read-only', (mounted: Awaited<ReturnType<typeof mountEmail>>) => mounted.reload(true)],
    ['unmounts', (mounted: Awaited<ReturnType<typeof mountEmail>>) => mounted.unmount()],
  ])('closes the host slash menu it opened when the editor %s', async (_, leave) => {
    const mounted = await mountEmail('host');
    await caretAfter('Hello');
    await userEvent.keyboard(' /');
    await vi.waitFor(() => expect(mounted.requests.at(-1)).toMatchObject({ type: 'slash', query: '' }));

    await leave(mounted);

    await vi.waitFor(() => expect(mounted.requests.at(-1)).toEqual({ type: 'slash-closed' }));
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
});
