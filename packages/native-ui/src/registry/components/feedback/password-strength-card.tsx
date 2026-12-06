import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { CircleCheckIcon } from '../../icons/lucide/circle-check-icon';
import { CircleIcon } from '../../icons/lucide/circle-icon';
import { usePlayOnReach, type IconHandle } from '../../lib/icon-motion';
import { Card, CardContent } from '../../ui/card';
import { Icon } from '../../ui/icon';
import { Progress, ProgressLabel, ProgressValue } from '../../ui/progress';
import { Text } from '../../ui/text';
import { cn } from '../../lib/utils';

/** How strong the password is, from the caller's own check. */
type PasswordStrengthCardValue = 'weak' | 'fair' | 'strong';

/** The meter's fill for each strength, out of 100: one step of three, two or three. */
const PASSWORD_STRENGTH_CARD_FILL: Record<PasswordStrengthCardValue, number> = { weak: 33, fair: 67, strong: 100 };

const PasswordStrengthCardContext = createContext<PasswordStrengthCardValue | null>(null);

function usePasswordStrengthCard(): PasswordStrengthCardValue {
  const strength = useContext(PasswordStrengthCardContext);
  if (strength === null) throw new Error('PasswordStrengthCard parts must be used within <PasswordStrengthCard>');
  return strength;
}

type PasswordStrengthCardProps = ComponentProps<typeof Card> & {
  strength: PasswordStrengthCardValue;
};

/**
 * How strong a password is and which of its requirements it meets, in a small Card. The caller rates
 * the password and owns every word:
 *
 *   <PasswordStrengthCard strength="fair">
 *     <PasswordStrengthCardMeter valueText="Fair">Password strength</PasswordStrengthCardMeter>
 *     <PasswordStrengthCardRequirements>
 *       <PasswordStrengthCardRequirement met>At least 15 characters</PasswordStrengthCardRequirement>
 *     </PasswordStrengthCardRequirements>
 *   </PasswordStrengthCard>
 */
function PasswordStrengthCard({ strength, size = 'sm', ...props }: PasswordStrengthCardProps): ReactNode {
  return (
    <PasswordStrengthCardContext.Provider value={strength}>
      <Card size={size} {...props} />
    </PasswordStrengthCardContext.Provider>
  );
}

type PasswordStrengthCardMeterProps = Omit<ComponentProps<typeof CardContent>, 'children'> & {
  /** The meter's name: shown above the bar and what a screen reader calls the bar. */
  children: string;
  /** The strength in words, such as `Fair`: shown beside the name, read as the bar's value and announced when it changes. */
  valueText: string;
};

/**
 * A progress bar filled a third for `weak`, two thirds for `fair` and full for `strong`, with its name
 * and `valueText` above it. `valueText` is the bar's value text and sits in a polite live region,
 * which Android reads out when it changes. On iOS, where the live region is not read, a change after
 * the first render is announced with AccessibilityInfo instead, so each platform speaks it once.
 * @throws {Error} when rendered outside a PasswordStrengthCard
 */
function PasswordStrengthCardMeter({
  children,
  valueText,
  className,
  ...props
}: PasswordStrengthCardMeterProps): ReactNode {
  const strength = usePasswordStrengthCard();
  const announced = useRef(valueText);

  useEffect(() => {
    if (announced.current === valueText) return;
    announced.current = valueText;
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(valueText);
  }, [valueText]);

  return (
    <CardContent className={className} {...props}>
      <Progress aria-label={children} value={PASSWORD_STRENGTH_CARD_FILL[strength]} getValueLabel={() => valueText}>
        <ProgressLabel>{children}</ProgressLabel>
        <ProgressValue accessibilityLiveRegion="polite">{() => valueText}</ProgressValue>
      </Progress>
    </CardContent>
  );
}

/** The list of requirements, one PasswordStrengthCardRequirement each. */
function PasswordStrengthCardRequirements({ className, ...props }: ComponentProps<typeof CardContent>): ReactNode {
  return <CardContent className={cn('cn-password-strength-card-requirements', className)} {...props} />;
}

type PasswordStrengthCardRequirementProps = ComponentPropsWithRef<typeof View> & {
  /** Whether the password meets it. */
  met?: boolean;
  /** Read after the requirement while it is met. A string, because a screen reader reads it and the app translates it. */
  metLabel?: string;
  /** Read after the requirement while it is not met. A string, because a screen reader reads it and the app translates it. */
  unmetLabel?: string;
  /** The requirement, as text. */
  children: string;
};

/**
 * One requirement: a check and foreground text while met, a circle and muted text while not. The check
 * plays once as the requirement becomes met, and not when the row is first drawn met. It is one element
 * for a screen reader, whose value text is `metLabel` or `unmetLabel`, so the state is heard after the
 * requirement.
 */
function PasswordStrengthCardRequirement({
  met = false,
  metLabel = 'Met',
  unmetLabel = 'Not met',
  className,
  children,
  ...props
}: PasswordStrengthCardRequirementProps): ReactNode {
  const icon = useRef<IconHandle>(null);
  usePlayOnReach(icon, met);
  return (
    <View
      accessible
      accessibilityValue={{ text: met ? metLabel : unmetLabel }}
      className={cn('cn-password-strength-card-requirement flex-row items-center', className)}
      {...props}
    >
      <Icon
        as={met ? CircleCheckIcon : CircleIcon}
        ref={icon}
        className="cn-password-strength-card-requirement-icon cn-password-strength-card-requirement-icon/text shrink-0"
      />
      <Text className={cn('min-w-0 flex-1', met ? 'text-foreground' : 'text-muted-foreground')}>{children}</Text>
    </View>
  );
}

export {
  PasswordStrengthCard,
  PasswordStrengthCardMeter,
  PasswordStrengthCardRequirement,
  PasswordStrengthCardRequirements,
};
export type {
  PasswordStrengthCardMeterProps,
  PasswordStrengthCardProps,
  PasswordStrengthCardRequirementProps,
  PasswordStrengthCardValue,
};
