import type { ReactNode } from 'react';
import { CircleAlertIcon } from 'lucide-react';
import { Button } from '@/registry/bases/base-ui/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/registry/bases/base-ui/ui/tooltip';

interface ProblemMarkerProps {
  /** The id of the hidden text that holds the messages, which the marked text is described by. */
  id: string;
  messages: readonly string[];
  /** The button's accessible name, in the host's words. */
  label: string;
}

/**
 * The button that shows a problem's messages on hover and on focus, and describes the marked text by the same
 * messages. A profile editor's F8 handler reaches it by its `problem-marker` slot, inside the editor's own root.
 */
function ProblemMarker({ id, messages, label }: ProblemMarkerProps): ReactNode {
  const text = messages.join('. ');
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              data-slot="problem-marker"
              data-mark-id={id}
              aria-label={label}
              aria-describedby={id}
              className="cn-editor-problem"
            >
              <CircleAlertIcon aria-hidden />
            </Button>
          }
        />
        <TooltipContent side="top">{text}</TooltipContent>
      </Tooltip>
      <span id={id} className="sr-only">
        {text}
      </span>
    </>
  );
}

export { ProblemMarker };
export type { ProblemMarkerProps };
