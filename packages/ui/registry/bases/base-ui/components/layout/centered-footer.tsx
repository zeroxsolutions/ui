import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/registry/bases/base-ui/lib/utils';

/**
 * The strip across the foot of a site, at least `--footer-height` tall, 56px where the page sets none: a line of
 * small text, whose links it underlines.
 */
function CenteredFooter({ className, children, ...props }: ComponentProps<'footer'>): ReactNode {
  return (
    <footer
      data-slot="centered-footer"
      className={cn(
        'flex min-h-[var(--footer-height,calc(var(--spacing)*14))] w-full items-center justify-center px-5 xl:px-7',
        className,
      )}
      {...props}
    >
      <div className="text-muted-foreground text-center text-xs leading-loose sm:text-sm [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </div>
    </footer>
  );
}

export { CenteredFooter };
