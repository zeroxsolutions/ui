'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import type { ComponentProps, ReactNode } from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { ArrowLeftIcon } from '@/registry/bases/base-ui/icons/lucide/arrow-left-icon';
import { ArrowRightIcon } from '@/registry/bases/base-ui/icons/lucide/arrow-right-icon';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/** A page the pager leads to. */
interface DocsPagerPage {
  name: string;
  url: string;
}

/** `text` draws each page's name, `icon` the arrow alone with the name kept for assistive technology. */
type DocsPagerVariant = 'text' | 'icon';

const [DocsPagerProvider, useDocsPager] = createFamilyContext<{ variant: DocsPagerVariant }>('DocsPager');

interface DocsPagerProps extends ComponentProps<'nav'> {
  /** The page before this one; left out of the first page. */
  previous?: DocsPagerPage;
  /** The page after this one; left out of the last page. */
  next?: DocsPagerPage;
  /** `text` when omitted, or `icon`, for a pager beside a page's title. */
  variant?: DocsPagerVariant;
}

/**
 * Links to the page before and the page after this one, a `nav` named `Pager` unless `aria-label` names it; a page
 * that draws two names each. Given no children it draws a link per page it was given, and nothing for neither.
 */
function DocsPager({ previous, next, variant = 'text', className, children, ...props }: DocsPagerProps): ReactNode {
  if (children === undefined && !previous && !next) return null;
  return (
    <DocsPagerProvider value={{ variant }}>
      <nav
        data-slot="docs-pager"
        data-variant={variant}
        aria-label="Pager"
        className={cn(
          'flex items-center gap-2 data-[variant=text]:w-full data-[variant=text]:*:data-[slot=docs-pager-next]:ml-auto',
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            {previous && <DocsPagerPrevious href={previous.url}>{previous.name}</DocsPagerPrevious>}
            {next && <DocsPagerNext href={next.url}>{next.name}</DocsPagerNext>}
          </>
        )}
      </nav>
    </DocsPagerProvider>
  );
}

interface DocsPagerPreviousProps extends ComponentProps<Host['Link']> {
  /** Read before the page's name by assistive technology; `Previous:` when omitted. */
  label?: string;
}

/** The link to the page before, the host's own; its children are that page's name. Its arrow plays on hover or focus. */
function DocsPagerPrevious({ label = 'Previous:', className, children, ...props }: DocsPagerPreviousProps): ReactNode {
  const { Link } = useHost();
  const { variant } = useDocsPager('DocsPagerPrevious');
  const arrow = useAnimatedIcon();
  return (
    <Link
      data-slot="docs-pager-previous"
      rel="prev"
      className={cn(buttonVariants({ variant: 'secondary', size: variant === 'icon' ? 'icon-sm' : 'sm' }), className)}
      {...mergeProps<'a'>(arrow.handlers, props)}
      href={props.href}
    >
      <ArrowLeftIcon ref={arrow.ref} aria-hidden />
      <span className="sr-only">{label} </span>
      <span className={variant === 'icon' ? 'sr-only' : undefined}>{children}</span>
    </Link>
  );
}

interface DocsPagerNextProps extends ComponentProps<Host['Link']> {
  /** Read before the page's name by assistive technology; `Next:` when omitted. */
  label?: string;
}

/** The link to the page after, the host's own; its children are that page's name. Its arrow plays on hover or focus. */
function DocsPagerNext({ label = 'Next:', className, children, ...props }: DocsPagerNextProps): ReactNode {
  const { Link } = useHost();
  const { variant } = useDocsPager('DocsPagerNext');
  const arrow = useAnimatedIcon();
  return (
    <Link
      data-slot="docs-pager-next"
      rel="next"
      className={cn(buttonVariants({ variant: 'secondary', size: variant === 'icon' ? 'icon-sm' : 'sm' }), className)}
      {...mergeProps<'a'>(arrow.handlers, props)}
      href={props.href}
    >
      <span className="sr-only">{label} </span>
      <span className={variant === 'icon' ? 'sr-only' : undefined}>{children}</span>
      <ArrowRightIcon ref={arrow.ref} aria-hidden />
    </Link>
  );
}

export { DocsPager, DocsPagerPrevious, DocsPagerNext };
export type { DocsPagerPage, DocsPagerVariant, DocsPagerProps, DocsPagerPreviousProps, DocsPagerNextProps };
