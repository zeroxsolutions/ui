'use client';

import { useMemo, useState, type ReactNode } from 'react';

import {
  emailProfile,
  type EditorEmailBlock,
  type VariableDeclaration,
} from '@zeroxsolutions/editor-core/profiles/index';
import { createEmailRenderer, type EmailTheme } from '@zeroxsolutions/editor-core/template/email/index';

import {
  EmailEditor,
  EmailEditorContent,
  EmailEditorFooter,
  EmailEditorPreview,
  EmailEditorTabs,
  EmailEditorToolbar,
  type EmailEditorPreviewInput,
} from '@/registry/bases/base-ui/editor/profiles/email/email-editor';

const variables: VariableDeclaration[] = [
  { name: 'first_name', type: 'string', label: 'first name', sampleValue: 'Lan' },
  { name: 'account_url', type: 'url', label: 'account link', sampleValue: 'https://example.com/account' },
];

const profile = emailProfile({ variables });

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

// Inline, so the preview, a sandboxed frame with no origin, requests nothing.
const logo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="48"><rect width="240" height="48" rx="8" fill="#007A55"/><text x="120" y="31" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#ECFDF5" text-anchor="middle">ZUI</text></svg>',
  );

const previewInput: EmailEditorPreviewInput = {
  subject: 'Your week at ZUI',
  preheader: 'What changed, and what comes next.',
  locale: 'en',
  layoutProps: { logo: { url: logo, alt: 'ZUI', width: 120 }, footer: ['ZUI'] },
};

const emailEditorStickyToolbarDemoText = (id: string, content: string): EditorEmailBlock => ({
  id,
  key: id,
  type: 'paragraph',
  attributes: {},
  content: { text: content },
});

const initial: EditorEmailBlock[] = [
  emailEditorStickyToolbarDemoText('greeting', 'Hi {{first_name}}, here is your week.'),
  emailEditorStickyToolbarDemoText(
    'one',
    '**Documents.** Three new pages were shared with your team, and two are waiting for your review.',
  ),
  emailEditorStickyToolbarDemoText(
    'two',
    '**Members.** Minh joined the design group, and the support group now has a shared inbox.',
  ),
  emailEditorStickyToolbarDemoText(
    'three',
    '**Billing.** Your next invoice is sent on the first day of next month, at the same price.',
  ),
  emailEditorStickyToolbarDemoText(
    'four',
    '**Security.** Two people turned on passkeys. Ask the rest of your team to do the same.',
  ),
  emailEditorStickyToolbarDemoText(
    'five',
    '**Next week.** The editor gets presets you can share across your workspace.',
  ),
  {
    id: 'open',
    key: 'open',
    type: 'button',
    attributes: { align: 'center' },
    content: { label: 'Open your account', href: '{{account_url}}' },
  },
  emailEditorStickyToolbarDemoText('end', 'Reply to this email if anything looks wrong.'),
];

/**
 * The email editor's parts placed by the host: its toolbar and the Edit and Preview tabs in a header that stays at
 * the top while the email scrolls under it, then the content, the preview and the footer.
 */
function EmailEditorStickyToolbarDemo(): ReactNode {
  const [blocks, setBlocks] = useState(initial);
  const renderer = useMemo(() => createEmailRenderer({ theme }), []);
  return (
    <EmailEditor
      label="Email body"
      profile={profile}
      value={blocks}
      onChange={setBlocks}
      renderer={renderer}
      previewInput={previewInput}
      sender="ZUI"
      className="max-w-2xl"
    >
      <header className="bg-background sticky top-0 z-10 flex items-center gap-3 border-b py-2">
        <EmailEditorToolbar className="min-w-0" />
        <EmailEditorTabs className="ms-auto shrink-0" />
      </header>
      <EmailEditorContent />
      <EmailEditorPreview />
      <EmailEditorFooter />
    </EmailEditor>
  );
}

export { EmailEditorStickyToolbarDemo };
