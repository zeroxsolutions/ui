import * as React from 'react';

import { StatusIndicator } from '@/registry/bases/base-ui/components/feedback/status-indicator';
import { Card, CardDescription } from '@/registry/bases/base-ui/ui/card';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import type { StatusTone } from '@/registry/bases/base-ui/types/status-tone';

/**
 * A card pressed as one button, with room for controls of its own. The consumer
 * composes `CardHeader` + `CardTitle`, a `PressableCardDescription`, a
 * `CardFooter` holding a `PressableCardLabel` and a `PressableCardAction`, and,
 * when the card is pressed, a `PressableCardTrigger` that covers it. Defaults to
 * the small card size.
 */
function PressableCard({ size = 'sm', className, ...props }: React.ComponentProps<typeof Card>): React.ReactNode {
  return (
    <Card
      data-slot="pressable-card"
      size={size}
      className={cn('group/pressable-card relative h-full', className)}
      {...props}
    />
  );
}

/** The card's text, clamped to two lines. */
function PressableCardDescription({
  className,
  ...props
}: React.ComponentProps<typeof CardDescription>): React.ReactNode {
  return (
    <CardDescription data-slot="pressable-card-description" className={cn('line-clamp-2', className)} {...props} />
  );
}

interface PressableCardLabelProps extends React.ComponentProps<'span'> {
  /** The status a dot before the note reports; omit for a note with no dot. */
  tone?: StatusTone;
}

/**
 * The footer note (a count, or an attention message) in muted text. Given a `tone`, a
 * `StatusIndicator` before it carries the status, so the note stays readable at any tone.
 */
function PressableCardLabel({ tone, className, children, ...props }: PressableCardLabelProps): React.ReactNode {
  return (
    <span
      data-slot="pressable-card-label"
      className={cn('text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs', className)}
      {...props}
    >
      {tone && <StatusIndicator tone={tone} />}
      <span className="truncate">{children}</span>
    </span>
  );
}

/**
 * A control inside the card (e.g. a `Switch`). It stacks above the
 * `PressableCardTrigger`, so activating it does not press the card.
 */
function PressableCardAction({ className, ...props }: React.ComponentProps<'div'>): React.ReactNode {
  return <div data-slot="pressable-card-action" className={cn('relative z-20', className)} {...props} />;
}

/**
 * The button that presses the card. It covers the whole card below any
 * `PressableCardAction`, so the card is one keyboard stop, and draws its hover
 * and focus rings inside the card's edge; give it an `aria-label` saying what a press does.
 */
function PressableCardTrigger({
  type = 'button',
  className,
  ...props
}: React.ComponentProps<'button'>): React.ReactNode {
  return (
    <button
      data-slot="pressable-card-trigger"
      type={type}
      className={cn(
        'hover:inset-ring-foreground/20 cn-pressable-card-trigger cn-pressable-card-trigger-focus-ring absolute inset-0 z-10 cursor-pointer outline-none hover:inset-ring-1',
        className,
      )}
      {...props}
    />
  );
}

export { PressableCard, PressableCardAction, PressableCardDescription, PressableCardLabel, PressableCardTrigger };
export type { PressableCardLabelProps };
