'use client';

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { rectAnchor, type RectLike } from './selection-rect';

const rectPopoverVariants = cva(
  'cn-popover-content cn-popover-content-logical z-50 origin-(--transform-origin) outline-hidden',
  {
    variants: {
      size: {
        sm: 'w-64',
        default: 'w-72',
        lg: 'w-80',
        /** As wide as what it holds, as a bar of controls. */
        content: 'w-auto',
        /** As wide as what it holds on one line, and no wider than the screen leaves it. */
        row: 'w-max max-w-(--available-width)',
      },
    },
    defaultVariants: { size: 'default' },
  },
);

type RectPopoverProps = PopoverPrimitive.Popup.Props &
  Pick<PopoverPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> &
  VariantProps<typeof rectPopoverVariants> & {
    /** What the popup is placed against, in the viewport: a caret or a selection; null for nothing. */
    rect: RectLike | null;
  };

/**
 * A popover popup placed against a viewport rect (a caret or a selection) rather than a trigger. The design
 * system's `PopoverContent` hands its positioner no `anchor`, so this composes Base UI's parts under that popup's
 * style classes.
 */
function RectPopover({
  rect,
  size,
  className,
  align = 'center',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  inert,
  ...props
}: RectPopoverProps): ReactNode {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        anchor={rectAnchor(rect)}
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        // On the positioner, which also holds the focus guards Base UI puts on either side of the popup.
        inert={inert}
        className="isolate z-50"
      >
        <PopoverPrimitive.Popup
          data-slot="rect-popover"
          className={cn(rectPopoverVariants({ size }), className)}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export { RectPopover };
export type { RectPopoverProps };
