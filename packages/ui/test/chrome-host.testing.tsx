import { vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, smsProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import { createEmailRenderer, type EmailTheme } from '@zeroxsolutions/editor-core/template/email/index';
import { standardKit } from '../registry/bases/base-ui/editor/document/features/standard/index';
import { DocumentEditor } from '../registry/bases/base-ui/editor/document/react/document-editor';
import { EmailEditor } from '../registry/bases/base-ui/editor/profiles/email/email-editor';
import { SmsEditor } from '../registry/bases/base-ui/editor/profiles/sms/sms-editor';
import type { ChromeRequest, EditorChrome } from '../registry/bases/base-ui/editor/native/protocol';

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

export const hello: EditorEmailBlock[] = [
  { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text: 'Hello' } },
];

export interface Mounted {
  editor: IEditor;
  requests: ChromeRequest[];
}

const renderer = createEmailRenderer({ theme });
export const profile = emailProfile({ variables: [] });

/** Mounts the email editor with a preview, which the web draws under a Preview tab. */
export async function mountEmail(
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

export async function mountSms(): Promise<Mounted> {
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

export async function mountDocument(): Promise<Mounted> {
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
export async function caretAfter(text: string): Promise<void> {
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
