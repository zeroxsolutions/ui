import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * A strip across the foot of a page with a centred line of text in it, at least `--footer-height` tall, or as its style
 * draws it where the page sets none. The style tells the line's links from its text.
 */
function CenteredFooter({ className, children, ...props }: ComponentProps<'footer'>): ReactNode {
  return (
    <footer
      data-slot="centered-footer"
      className={cn('cn-centered-footer flex w-full items-center justify-center', className)}
      {...props}
    >
      <div className="cn-centered-footer-line text-muted-foreground text-center">{children}</div>
    </footer>
  );
}

export { CenteredFooter };
