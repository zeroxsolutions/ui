'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import type { ComponentProps, ReactNode } from 'react';

import { useAnimatedIcon } from '@/registry/bases/base-ui/hooks/use-animated-icon';
import { ArrowLeftIcon } from '@/registry/bases/base-ui/icons/lucide/arrow-left-icon';
import { ArrowRightIcon } from '@/registry/bases/base-ui/icons/lucide/arrow-right-icon';
import { useHost, type Host } from '@/registry/bases/base-ui/lib/host-provider';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { buttonVariants } from '@/registry/bases/base-ui/ui/button';

/** A page the pager leads to. */
interface IconPagerPage {
  name: string;
  url: string;
}

interface IconPagerProps extends ComponentProps<'nav'> {
  /** The page before this one; left out of the first page. */
  previous?: IconPagerPage;
  /** The page after this one; left out of the last page. */
  next?: IconPagerPage;
}

/**
 * Links to the page before and the page after this one, an arrow each whose page's name is kept for assistive
 * technology: a `nav` named `Pager` unless `aria-label` names it; a page that draws two pagers names each. Given no
 * children it draws a link per page it was given, and nothing for neither.
 */
function IconPager({ previous, next, className, children, ...props }: IconPagerProps): ReactNode {
  if (children === undefined && !previous && !next) return null;
  return (
    <nav
      data-slot="icon-pager"
      aria-label="Pager"
      className={cn('cn-icon-pager flex items-center', className)}
      {...props}
    >
      {children ?? (
        <>
          {previous && <IconPagerPrevious href={previous.url}>{previous.name}</IconPagerPrevious>}
          {next && <IconPagerNext href={next.url}>{next.name}</IconPagerNext>}
        </>
      )}
    </nav>
  );
}

interface IconPagerPreviousProps extends ComponentProps<Host['Link']> {
  /** Read before the page's name by assistive technology; `Previous:` when omitted. */
  label?: string;
}

/** The link to the page before, the host's own; its children are that page's name. Its arrow plays on hover or focus. */
function IconPagerPrevious({ label = 'Previous:', className, children, ...props }: IconPagerPreviousProps): ReactNode {
  const { Link } = useHost();
  const arrow = useAnimatedIcon();
  return (
    <Link
      data-slot="icon-pager-previous"
      rel="prev"
      className={cn(buttonVariants({ variant: 'secondary', size: 'icon-sm' }), className)}
      {...mergeProps<'a'>(arrow.handlers, props)}
      href={props.href}
    >
      <ArrowLeftIcon ref={arrow.ref} aria-hidden />
      <span className="sr-only">{label} </span>
      <span className="sr-only">{children}</span>
    </Link>
  );
}

interface IconPagerNextProps extends ComponentProps<Host['Link']> {
  /** Read before the page's name by assistive technology; `Next:` when omitted. */
  label?: string;
}

/** The link to the page after, the host's own; its children are that page's name. Its arrow plays on hover or focus. */
function IconPagerNext({ label = 'Next:', className, children, ...props }: IconPagerNextProps): ReactNode {
  const { Link } = useHost();
  const arrow = useAnimatedIcon();
  return (
    <Link
      data-slot="icon-pager-next"
      rel="next"
      className={cn(buttonVariants({ variant: 'secondary', size: 'icon-sm' }), className)}
      {...mergeProps<'a'>(arrow.handlers, props)}
      href={props.href}
    >
      <span className="sr-only">{label} </span>
      <span className="sr-only">{children}</span>
      <ArrowRightIcon ref={arrow.ref} aria-hidden />
    </Link>
  );
}

export { IconPager, IconPagerPrevious, IconPagerNext };
export type { IconPagerPage, IconPagerProps, IconPagerPreviousProps, IconPagerNextProps };
