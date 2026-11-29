'use client';

import { type ComponentProps, type ReactNode, useId } from 'react';

import { type Host, useHost } from '../../../../registry/bases/base-ui/lib/host-provider';
import { cn } from '../../../../registry/bases/base-ui/lib/utils';

interface SectionNotFoundProps extends ComponentProps<'div'> {
  /** The section the missing page would sit in, which names the list of its pages: `Docs`, `Components`. */
  section: string;
  /** The section's pages in reading order, a `SectionNotFoundPage` each. */
  children: ReactNode;
}

/**
 * A section's 404 body: the section's pages in place of the one asked for. The other platform's switch
 * links a page's counterpart without knowing whether this platform has it, so a reader who lands here
 * picks from the section instead.
 */
function SectionNotFound({ section, className, children, ...props }: SectionNotFoundProps): ReactNode {
  const headingId = useId();

  return (
    <div data-slot="section-not-found" className={cn('grid grid-cols-1 justify-items-center', className)} {...props}>
      <div className="flex w-full max-w-3xl flex-col gap-8 px-6 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
          <p className="text-muted-foreground">No page is published at this address.</p>
        </header>
        <section aria-labelledby={headingId} className="flex flex-col gap-3">
          <h2 id={headingId} className="text-xl font-semibold tracking-tight">
            {section}
          </h2>
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{children}</ul>
        </section>
      </div>
    </div>
  );
}

/** One of the section's pages, the host's own link. */
function SectionNotFoundPage(props: ComponentProps<Host['Link']>): ReactNode {
  const { Link } = useHost();
  return (
    <li>
      <Link data-slot="section-not-found-page" className="underline-offset-4 hover:underline" {...props} />
    </li>
  );
}

export { SectionNotFound, SectionNotFoundPage };
