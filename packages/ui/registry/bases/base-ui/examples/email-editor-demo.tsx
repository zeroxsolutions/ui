'use client';

import { useMemo, useState, type ReactNode } from 'react';

import { createEmailRenderer } from '@zeroxsolutions/editor-core/template/email/index';

import { simulatedUpload } from '@/registry/bases/base-ui/editor/document/uploads';
import { EmailEditor } from '@/registry/bases/base-ui/editor/profiles/email/email-editor';
import {
  emailEditorDemoCss,
  emailEditorDemoInitial,
  emailEditorDemoPreviewInput,
  emailEditorDemoProfile,
  emailEditorDemoTestimonial,
  emailEditorDemoTheme,
} from '@/registry/bases/base-ui/examples/email-editor-demo.content';

// Sends nothing: it fills the progress over two seconds, then answers a picture the site already serves.
const upload = simulatedUpload({
  address: () => 'https://ui.zeroxsolutions.com/og/docs/editor/email-editor/image.png',
});

/**
 * A welcome email opening on a hero, with a button and a text link to url variables, a callout, a testimonial block
 * of its own, two columns, a card, social links and the legal footer, and its preview, styled by a stylesheet of its
 * own over the theme.
 */
function EmailEditorDemo(): ReactNode {
  const [blocks, setBlocks] = useState(emailEditorDemoInitial);
  const renderer = useMemo(
    () =>
      createEmailRenderer({
        theme: emailEditorDemoTheme,
        css: emailEditorDemoCss,
        extraBlocks: [emailEditorDemoTestimonial],
      }),
    [],
  );
  return (
    <EmailEditor
      label="Email body"
      profile={emailEditorDemoProfile}
      blocks={[emailEditorDemoTestimonial]}
      value={blocks}
      onChange={setBlocks}
      upload={upload}
      renderer={renderer}
      previewInput={emailEditorDemoPreviewInput}
      sender="ZUI"
      className="max-w-2xl"
    />
  );
}

export { EmailEditorDemo };
