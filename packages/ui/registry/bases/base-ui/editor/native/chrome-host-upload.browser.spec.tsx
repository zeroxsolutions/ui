import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { heldUpload } from '../../../../../test/uploads';
import { media } from '../document/features/media/index';
import { standardKit } from '../document/features/standard/index';
import { DocumentEditor } from '../document/react/document-editor';
import type { ChromeRequest } from './protocol';

describe('an editor whose chrome a host draws', () => {
  it("asks the host for an upload with the slot's accept", async () => {
    const { upload } = heldUpload();
    const requests: ChromeRequest[] = [];
    let ready: IEditor | null = null;
    await render(
      <div className="style-nova p-12">
        <DocumentEditor
          chrome="host"
          features={[standardKit(), media({ upload })]}
          content={{
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Notes' }] }, { type: 'media' }],
          }}
          onReady={(editor) => (ready = editor)}
          onChromeRequest={(request) => requests.push(request)}
        />
      </div>,
    );
    await vi.waitFor(() => expect(ready).not.toBeNull());
    let opened = false;
    const opens = (event: Event) => {
      if (event.target instanceof HTMLInputElement && event.target.type === 'file') opened = true;
    };
    document.addEventListener('click', opens, true);

    await userEvent.click(page.getByRole('button', { name: 'Choose a file' }));

    await vi.waitFor(() =>
      expect(requests.filter((request) => request.type === 'upload')).toEqual([
        {
          type: 'upload',
          pos: 7,
          slot: 'src',
          accept: 'video/*',
          rect: { x: expect.any(Number), y: expect.any(Number), width: expect.any(Number), height: expect.any(Number) },
        },
      ]),
    );
    document.removeEventListener('click', opens, true);
    // The host's own picker takes the file, so the browser's is never opened.
    expect(opened).toBe(false);
  });
});
