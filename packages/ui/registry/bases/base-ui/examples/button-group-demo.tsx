import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from '@/registry/bases/base-ui/ui/button-group';

/** A toolbar of nested groups, a split button, a text cell beside a button, and a vertical pair. */
function ButtonGroupDemo(): ReactNode {
  return (
    <div className="flex flex-col items-start gap-4">
      <ButtonGroup aria-label="Navigation">
        <ButtonGroup>
          <Button variant="outline" size="icon" aria-label="Back">
            <ArrowLeft />
          </Button>
        </ButtonGroup>
        <ButtonGroup>
          <Button variant="outline">Archive</Button>
          <Button variant="outline">Report</Button>
          <Button variant="outline">Snooze</Button>
        </ButtonGroup>
        <ButtonGroup>
          <Button variant="outline" size="icon" aria-label="Next">
            <ArrowRight />
          </Button>
        </ButtonGroup>
      </ButtonGroup>
      <ButtonGroup aria-label="Save">
        <Button>Save</Button>
        <ButtonGroupSeparator />
        <Button size="icon" aria-label="More save options">
          <ChevronDown />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Price">
        <ButtonGroupText>USD</ButtonGroupText>
        <Button variant="outline">Change currency</Button>
      </ButtonGroup>
      <ButtonGroup orientation="vertical" aria-label="Zoom">
        <Button variant="outline">Zoom in</Button>
        <Button variant="outline">Zoom out</Button>
      </ButtonGroup>
    </div>
  );
}

export { ButtonGroupDemo };
