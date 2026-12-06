'use client';

import { type ReactNode, Suspense } from 'react';

import { usePublishPlatformChoice } from '../../hooks/use-platform-choice';

/**
 * Reads the page's platform, engine and style from its URL for every tab set and native install on the page,
 * and draws nothing. Each of them renders one, so a page needs no provider; the reads agree.
 */
function PlatformChoiceFromUrl(): ReactNode {
  return (
    <Suspense fallback={null}>
      <PlatformChoiceFromUrlReader />
    </Suspense>
  );
}

function PlatformChoiceFromUrlReader(): ReactNode {
  usePublishPlatformChoice();
  return null;
}

export { PlatformChoiceFromUrl };
