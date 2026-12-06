import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/registry/bases/base-ui/ui/tooltip';

/** An outline button that shows "Add to library" while hovered or focused. */
function TooltipDemo(): ReactNode {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>Hover</TooltipTrigger>
      <TooltipContent>Add to library</TooltipContent>
    </Tooltip>
  );
}

export { TooltipDemo };
