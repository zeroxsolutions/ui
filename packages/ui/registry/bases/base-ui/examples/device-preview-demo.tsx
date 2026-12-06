import type { ReactNode } from 'react';

import { CodeCard, CodeCardCode, CodeCardContent } from '@/registry/bases/base-ui/components/data-display/code-card';
import {
  DevicePreview,
  DevicePreviewCode,
  DevicePreviewStage,
  DevicePreviewToolbar,
} from '@/registry/bases/base-ui/components/layout/device-preview';
import { Button } from '@/registry/bases/base-ui/ui/button';

/** A button shown live at the device picked, over its source. */
function DevicePreviewDemo(): ReactNode {
  return (
    <div className="w-full">
      <DevicePreview>
        <DevicePreviewToolbar />
        <DevicePreviewStage>
          <Button>Book a berth</Button>
        </DevicePreviewStage>
        <DevicePreviewCode>
          <CodeCard variant="plain" code={'<Button>Book a berth</Button>'} language="tsx">
            <CodeCardContent>
              <CodeCardCode />
            </CodeCardContent>
          </CodeCard>
        </DevicePreviewCode>
      </DevicePreview>
    </div>
  );
}

export { DevicePreviewDemo };
