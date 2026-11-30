import { useState, type ReactNode } from 'react';

import { OneTimeCodeInput } from '@/components/data-entry/one-time-code-input';

function OneTimeCodeInputDemo(): ReactNode {
  const [code, setCode] = useState('');

  return <OneTimeCodeInput aria-label="Verification code" pattern="3-3" value={code} onChange={setCode} />;
}

export { OneTimeCodeInputDemo };
