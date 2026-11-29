import type { ReactNode } from 'react';

import { CodeCard, CodeCardCode, CodeCardContent } from '@/registry/bases/base-ui/components/data-display/code-card';
import {
  ComponentPreview,
  ComponentPreviewCode,
  ComponentPreviewStage,
  ComponentPreviewToolbar,
} from '@/registry/bases/base-ui/components/layout/component-preview';
import { Button } from '@/registry/bases/base-ui/ui/button';

/** A button shown live at the device picked, over its source. */
function ComponentPreviewDemo(): ReactNode {
  return (
    <div className="w-full">
      <ComponentPreview>
        <ComponentPreviewToolbar />
        <ComponentPreviewStage>
          <Button>Book a berth</Button>
        </ComponentPreviewStage>
        <ComponentPreviewCode>
          <CodeCard variant="plain" code={'<Button>Book a berth</Button>'} language="tsx">
            <CodeCardContent>
              <CodeCardCode />
            </CodeCardContent>
          </CodeCard>
        </ComponentPreviewCode>
      </ComponentPreview>
    </div>
  );
}

export { ComponentPreviewDemo };
