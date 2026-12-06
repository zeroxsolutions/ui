'use dom';

import type { ReactNode } from 'react';
import {
  EmailPreview as WebEmailPreview,
  EmailPreviewFrame as WebEmailPreviewFrame,
} from '@/components/editor/web/editor/profiles/email/email-preview';
import { DEFAULT_PROFILE_MESSAGES } from '@/components/editor/web/editor/profiles/messages';
import '@/components/editor/web/content.css';
import type { EmailPreviewFrameContentProps } from '../../lib/editor-bridge';

/**
 * The rendered email in the web preview's own frame, drawn in a DOM component: a sandboxed frame that runs only its
 * own height report, by its nonce, answers the email's `prefers-color-scheme` queries in `theme`, and is as tall as
 * the email, so the WebView around it grows with it. A bare `srcDoc` frame would do none of that.
 */
function EmailPreviewFrame({ html, title, style, theme }: EmailPreviewFrameContentProps): ReactNode {
  return (
    <div className={theme === 'dark' ? `style-${style} dark` : `style-${style}`}>
      <WebEmailPreview html={html} messages={{ ...DEFAULT_PROFILE_MESSAGES, emailPreview: title }}>
        <WebEmailPreviewFrame />
      </WebEmailPreview>
    </div>
  );
}

export default EmailPreviewFrame;
