import type { ReactNode } from 'react';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { vi } from 'vitest';
import type { DocJSON, EditorFeature, IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  DocumentEditor,
  DocumentEditorBlockMenu,
  DocumentEditorContent,
  DocumentEditorSlashMenu,
} from '../../registry/bases/base-ui/editor/document/react/document-editor';

/** The Document Editor with its slash menu, as a host draws it. */
function DocumentEditorHarness({
  features,
  content,
  onReady,
}: {
  features: EditorFeature[];
  content?: DocJSON;
  onReady(editor: IEditor): void;
}): ReactNode {
  return (
    <div className="style-nova" style={{ padding: '0 80px' }}>
      <DocumentEditor features={features} content={content} onReady={onReady}>
        <DocumentEditorContent />
        <DocumentEditorBlockMenu />
        <DocumentEditorSlashMenu />
      </DocumentEditor>
    </div>
  );
}

/** Mounts the Document Editor holding `features` and answers its facade once it is ready. */
export async function mountDocumentEditor(features: EditorFeature[], content?: DocJSON): Promise<IEditor> {
  let ready: IEditor | null = null;
  await render(<DocumentEditorHarness features={features} content={content} onReady={(editor) => (ready = editor)} />);
  return vi.waitFor(() => {
    if (ready === null || document.querySelector('.ProseMirror') === null) throw new Error('the editor is not mounted');
    return ready;
  });
}

/** The first element `selector` finds whose text holds `text`, waited for. */
export function findElement(selector: string, text = ''): Promise<HTMLElement> {
  return vi.waitFor(() => {
    const found = [...document.querySelectorAll<HTMLElement>(selector)].find((element) =>
      (element.textContent ?? '').includes(text),
    );
    if (!found) throw new Error(`no ${selector} holding "${text}"`);
    return found;
  });
}

/** Types `/` at the end of the document's last paragraph and picks the slash item titled `title`. */
export async function insertFromSlashMenu(title: string): Promise<void> {
  await userEvent.click(await findElement('.ProseMirror p'));
  await userEvent.keyboard('{End}/');
  await userEvent.click(
    await findElement('[data-slot=document-editor-slash-menu] [data-slot=editor-menu-item]', title),
  );
}
