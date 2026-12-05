'use client';

import { useState, type ReactNode } from 'react';

import { SmsEditor } from '@/registry/bases/base-ui/editor/profiles/sms/sms-editor';
import { smsEditorDemoBody, smsEditorDemoProfile } from '@/registry/bases/base-ui/examples/sms-editor-demo.content';

/** A one-segment sign-in code message. The meter counts `{{code}}` as its literal text, not the code it stands for. */
function SmsEditorDemo(): ReactNode {
  const [body, setBody] = useState(smsEditorDemoBody);
  return (
    <SmsEditor label="Message" profile={smsEditorDemoProfile} value={body} onChange={setBody} className="max-w-2xl" />
  );
}

export { SmsEditorDemo };
