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
interface TextPagerPage {
  name: string;
  url: string;
}

interface TextPagerProps extends ComponentProps<'nav'> {
  /** The page before this one; left out of the first page. */
  previous?: TextPagerPage;
  /** The page after this one; left out of the last page. */
  next?: TextPagerPage;
}

/**
 * Links to the page before and the page after this one, each by its page's name, at the two ends of the width: a
 * `nav` named `Pager` unless `aria-label` names it; a page that draws two pagers names each. Given no children it
 * draws a link per page it was given, and nothing for neither.
 */
function TextPager({ previous, next, className, children, ...props }: TextPagerProps): ReactNode {
  if (children === undefined && !previous && !next) return null;
  return (
    <nav
      data-slot="text-pager"
      aria-label="Pager"
      className={cn('cn-text-pager flex w-full items-center *:data-[slot=text-pager-next]:ml-auto', className)}
      {...props}
    >
      {children ?? (
        <>
          {previous && <TextPagerPrevious href={previous.url}>{previous.name}</TextPagerPrevious>}
          {next && <TextPagerNext href={next.url}>{next.name}</TextPagerNext>}
        </>
      )}
    </nav>
  );
}

interface TextPagerPreviousProps extends ComponentProps<Host['Link']> {
  /** Read before the page's name by assistive technology; `Previous:` when omitted. */
  label?: string;
}

/** The link to the page before, the host's own; its children are that page's name. Its arrow plays on hover or focus. */
function TextPagerPrevious({ label = 'Previous:', className, children, ...props }: TextPagerPreviousProps): ReactNode {
  const { Link } = useHost();
  const arrow = useAnimatedIcon();
  return (
    <Link
      data-slot="text-pager-previous"
      rel="prev"
      className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), className)}
      {...mergeProps<'a'>(arrow.handlers, props)}
      href={props.href}
    >
      <ArrowLeftIcon ref={arrow.ref} aria-hidden />
      <span className="sr-only">{label} </span>
      <span>{children}</span>
    </Link>
  );
}

interface TextPagerNextProps extends ComponentProps<Host['Link']> {
  /** Read before the page's name by assistive technology; `Next:` when omitted. */
  label?: string;
}

/** The link to the page after, the host's own; its children are that page's name. Its arrow plays on hover or focus. */
function TextPagerNext({ label = 'Next:', className, children, ...props }: TextPagerNextProps): ReactNode {
  const { Link } = useHost();
  const arrow = useAnimatedIcon();
  return (
    <Link
      data-slot="text-pager-next"
      rel="next"
      className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), className)}
      {...mergeProps<'a'>(arrow.handlers, props)}
      href={props.href}
    >
      <span className="sr-only">{label} </span>
      <span>{children}</span>
      <ArrowRightIcon ref={arrow.ref} aria-hidden />
    </Link>
  );
}

export { TextPager, TextPagerPrevious, TextPagerNext };
export type { TextPagerPage, TextPagerProps, TextPagerPreviousProps, TextPagerNextProps };
