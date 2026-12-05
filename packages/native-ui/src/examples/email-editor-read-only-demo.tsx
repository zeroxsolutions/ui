import type { ReactNode } from 'react';
import { emailProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';

import { EmailEditor } from '@/components/editor/email-editor';

/** A line holding a link to a web page. */
const READ_ONLY_BLOCKS: EditorEmailBlock[] = [
  {
    id: 'guide',
    key: 'guide',
    type: 'paragraph',
    attributes: {},
    content: { text: 'Read the [getting started guide](https://example.com/guide) first.' },
  },
];

/** The default email profile, which declares no variable. */
const READ_ONLY_PROFILE = emailProfile();

/** A read-only email editor holding a link, which a tap opens on the device rather than in the editor's page. */
function EmailEditorReadOnlyDemo(): ReactNode {
  return <EmailEditor profile={READ_ONLY_PROFILE} value={READ_ONLY_BLOCKS} label="Sent email" readOnly />;
}

export { EmailEditorReadOnlyDemo };
