import { useState, type ReactNode } from 'react';
import { SmsEditor } from '@/components/editor/sms-editor';
import { smsEditorDemoBody, smsEditorDemoProfile } from '@/examples/sms-editor-demo.content';

/**
 * An SMS editor whose host keeps the body in its state and hands back each body `onChange` reports, as a form does.
 * Typing `{{`, or the toolbar's braces, offers the declared variables; the meter counts what the body costs.
 */
function SmsEditorDemo(): ReactNode {
  const [body, setBody] = useState(smsEditorDemoBody);
  return <SmsEditor profile={smsEditorDemoProfile} value={body} label="Message" onChange={setBody} />;
}

export { SmsEditorDemo };
