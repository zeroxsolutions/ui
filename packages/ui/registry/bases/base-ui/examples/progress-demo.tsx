import type { ReactNode } from 'react';

import { Progress, ProgressLabel, ProgressValue } from '@/registry/bases/base-ui/ui/progress';

/** Three bars at 20, 60 and 100 percent, and one at 56 percent with its label and value. */
function ProgressDemo(): ReactNode {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Progress value={20} aria-label="Download" />
      <Progress value={60} aria-label="Upload" />
      <Progress value={100} aria-label="Sync" />
      <Progress value={56}>
        <ProgressLabel>Upload progress</ProgressLabel>
        <ProgressValue />
      </Progress>
    </div>
  );
}

export { ProgressDemo };
