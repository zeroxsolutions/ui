import { useState, type ReactNode } from 'react';
import { smsProfile } from '@zeroxsolutions/editor-core/profiles/index';

import { SmsEditor } from '@/components/editor/sms-editor';

/** A one-segment SMS that greets a customer by name and sends them a code. */
const SMS_PROFILE = smsProfile({
  variables: [
    { name: 'first_name', label: 'First name', type: 'string' },
    { name: 'code', label: 'Code', type: 'string' },
  ],
});

/**
 * An SMS editor whose host keeps the body in its state and hands back each body `onChange` reports, as a form does.
 * Typing `{{`, or the toolbar's braces, offers the declared variables; the meter counts what the body costs.
 */
function SmsEditorDemo(): ReactNode {
  const [body, setBody] = useState('Hi {{first_name}}, your code is {{code}}.');
  return <SmsEditor profile={SMS_PROFILE} value={body} label="Message" onChange={setBody} />;
}

export { SmsEditorDemo };
