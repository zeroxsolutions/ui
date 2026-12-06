import { smsProfile } from '@zeroxsolutions/editor-core/profiles/index';

/** One variable, the code the message carries. */
export const smsEditorDemoProfile = smsProfile({
  variables: [{ name: 'code', type: 'string', label: 'code', sampleValue: '482913' }],
});

/** A one-segment sign-in code message. */
export const smsEditorDemoBody = 'Your sign-in code is {{code}}. It expires in 10 minutes.';
