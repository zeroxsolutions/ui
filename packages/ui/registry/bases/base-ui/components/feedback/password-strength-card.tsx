'use client';

import * as React from 'react';

import { CircleCheckIcon, type CircleCheckIconHandle } from '@/registry/bases/base-ui/icons/lucide/circle-check-icon';
import { CircleIcon, type CircleIconHandle } from '@/registry/bases/base-ui/icons/lucide/circle-icon';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Card, CardContent } from '@/registry/bases/base-ui/ui/card';
import { Progress, ProgressLabel, ProgressValue } from '@/registry/bases/base-ui/ui/progress';

/** How strong the password is, from the caller's own check. */
type PasswordStrengthCardValue = 'weak' | 'fair' | 'strong';

/** The meter's step for each strength, out of `PASSWORD_STRENGTH_CARD_STEPS`. */
const PASSWORD_STRENGTH_CARD_STEP: Record<PasswordStrengthCardValue, number> = { weak: 1, fair: 2, strong: 3 };
const PASSWORD_STRENGTH_CARD_STEPS = 3;

const PasswordStrengthCardContext = React.createContext<PasswordStrengthCardValue | null>(null);

function usePasswordStrengthCard(): PasswordStrengthCardValue {
  const strength = React.useContext(PasswordStrengthCardContext);
  if (strength === null) throw new Error('PasswordStrengthCard parts must be used within <PasswordStrengthCard>');
  return strength;
}

interface PasswordStrengthCardProps extends React.ComponentProps<typeof Card> {
  strength: PasswordStrengthCardValue;
}

/**
 * How strong a password is and which of its requirements it meets, in a small `Card`. The caller
 * rates the password and owns every word; the root carries `strength` as `data-strength`:
 *
 *   <PasswordStrengthCard strength="fair">
 *     <PasswordStrengthCardMeter valueText="Fair">Password strength</PasswordStrengthCardMeter>
 *     <PasswordStrengthCardRequirements>
 *       <PasswordStrengthCardRequirement met>At least 15 characters</PasswordStrengthCardRequirement>
 *     </PasswordStrengthCardRequirements>
 *   </PasswordStrengthCard>
 */
function PasswordStrengthCard({ strength, size = 'sm', ...props }: PasswordStrengthCardProps): React.ReactNode {
  return (
    <PasswordStrengthCardContext.Provider value={strength}>
      <Card data-slot="password-strength-card" data-strength={strength} size={size} {...props} />
    </PasswordStrengthCardContext.Provider>
  );
}

interface PasswordStrengthCardMeterProps extends Omit<
  React.ComponentProps<typeof Progress>,
  'value' | 'min' | 'max' | 'getAriaValueText' | 'children'
> {
  /** The meter's name, shown above its bar. */
  children: React.ReactNode;
  /** The strength in words, such as `Fair`: shown beside the name, read as the bar's value and announced when it changes. */
  valueText: string;
}

/**
 * Upstream's `Progress` with the root's strength as one step of three (weak), two (fair) or three
 * (strong), its children as the bar's name and `valueText` beside it and as the bar's value text. A
 * polite live region beside the bar reads `valueText` out each time it changes, which a progressbar's
 * own value text does not.
 */
function PasswordStrengthCardMeter({
  children,
  valueText,
  className,
  ...props
}: PasswordStrengthCardMeterProps): React.ReactNode {
  const strength = usePasswordStrengthCard();
  return (
    <CardContent>
      <Progress
        data-slot="password-strength-card-meter"
        value={PASSWORD_STRENGTH_CARD_STEP[strength]}
        min={0}
        max={PASSWORD_STRENGTH_CARD_STEPS}
        getAriaValueText={() => valueText}
        className={className}
        {...props}
      >
        <ProgressLabel>{children}</ProgressLabel>
        <ProgressValue>{() => valueText}</ProgressValue>
      </Progress>
      {/* A progressbar's children are presentational, so the live region sits beside it. */}
      <span role="status" aria-live="polite" className="sr-only">
        {valueText}
      </span>
    </CardContent>
  );
}

/** The list of requirements, one `PasswordStrengthCardRequirement` each. */
function PasswordStrengthCardRequirements({ className, ...props }: React.ComponentProps<'ul'>): React.ReactNode {
  return (
    <CardContent>
      <ul
        data-slot="password-strength-card-requirements"
        className={cn('cn-password-strength-card-requirements flex flex-col', className)}
        {...props}
      />
    </CardContent>
  );
}

interface PasswordStrengthCardRequirementProps extends React.ComponentProps<'li'> {
  /** Whether the password meets it; carried as `data-met`. */
  met?: boolean;
  /**
   * Read after the requirement while it is met; `Met` when omitted. A string, because a screen reader
   * reads it and the app translates it.
   */
  metLabel?: string;
  /**
   * Read after the requirement while it is not met; `Not met` when omitted. A string, because a screen
   * reader reads it and the app translates it.
   */
  unmetLabel?: string;
}

/**
 * One requirement: a circle-check and foreground text when met, a circle and muted text when not. The
 * icons are hidden from a screen reader, which hears `metLabel` or `unmetLabel` after the children
 * instead. The icons stay still under the pointer; the circle-check draws itself in once each time
 * `met` turns true after the first render.
 */
function PasswordStrengthCardRequirement({
  met = false,
  metLabel = 'Met',
  unmetLabel = 'Not met',
  className,
  children,
  ...props
}: PasswordStrengthCardRequirementProps): React.ReactNode {
  // Holding a ref turns each icon's own hover animation off.
  const metIconRef = React.useRef<CircleCheckIconHandle>(null);
  const unmetIconRef = React.useRef<CircleIconHandle>(null);
  const wasMetRef = React.useRef(met);

  React.useEffect(() => {
    if (met && !wasMetRef.current) metIconRef.current?.startAnimation();
    wasMetRef.current = met;
  }, [met]);

  return (
    <li
      data-slot="password-strength-card-requirement"
      data-met={met || undefined}
      className={cn(
        'cn-password-strength-card-requirement text-muted-foreground data-met:text-foreground flex items-center',
        className,
      )}
      {...props}
    >
      {met ? (
        <CircleCheckIcon
          ref={metIconRef}
          aria-hidden
          size={16}
          className="cn-password-strength-card-requirement-icon shrink-0"
        />
      ) : (
        <CircleIcon
          ref={unmetIconRef}
          aria-hidden
          size={16}
          className="cn-password-strength-card-requirement-icon shrink-0"
        />
      )}
      <span className="min-w-0 flex-1">
        {children}
        <span className="sr-only">, {met ? metLabel : unmetLabel}</span>
      </span>
    </li>
  );
}

export {
  PasswordStrengthCard,
  PasswordStrengthCardMeter,
  PasswordStrengthCardRequirements,
  PasswordStrengthCardRequirement,
};
export type { PasswordStrengthCardValue };
