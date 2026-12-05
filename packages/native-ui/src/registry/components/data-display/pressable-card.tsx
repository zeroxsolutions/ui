import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useState,
  type ComponentProps,
  type ComponentPropsWithRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Pressable, View } from 'react-native';
import { useFocusVisible } from '../../lib/focus-visible';
import { cn } from '../../lib/utils';
import { Card, CardDescription } from '../../ui/card';
import { Text, TextClassContext } from '../../ui/text';
import { StatusIndicator, type StatusTone } from '../feedback/status-indicator';

/** Whether a press on the card outside its trigger is down, which the trigger draws as its own. */
const PressableCardPressedContext = createContext(false);

/**
 * A card pressed as one button, with room for controls of its own, the small Card unless given another `size`.
 * Compose a `CardHeader` holding `CardTitle` and a `PressableCardDescription`, a `CardFooter` holding a
 * `PressableCardLabel` and a `PressableCardAction`, and, when the card is pressed, a `PressableCardTrigger` as its
 * direct child. A press anywhere on the card runs the trigger's `onPress`, but on a control inside a
 * `PressableCardAction`, which takes the press itself.
 */
function PressableCard({ size = 'sm', className, children, ...props }: ComponentProps<typeof Card>): ReactNode {
  const [pressed, setPressed] = useState(false);
  const trigger = Children.toArray(children).find(
    (child): child is ReactElement<PressableCardTriggerProps> =>
      isValidElement(child) && child.type === PressableCardTrigger,
  );
  // No h-full, unlike the web twin. A row of cards stretches each to the tallest by default, and in a column a
  // percentage height reads the screen's height and stretches every card to it.
  const card = (
    <Card size={size} className={cn('relative', className)} {...props}>
      {children}
    </Card>
  );
  if (trigger === undefined) return card;

  // A view stacks above its siblings only, so a control in the footer cannot rise above a trigger laid over
  // the card as the web's does. The trigger lies under the card's content instead, and this press area
  // around the card takes a press that lands on the content, which a control inside the content keeps for
  // itself. It is not an accessibility element, so the trigger and the controls stay ones of their own.
  // It grows into a box taller than the card, such as a grid cell stretched to its row, so a card given
  // `grow` can fill the cell.
  return (
    <PressableCardPressedContext.Provider value={pressed}>
      <Pressable
        accessible={false}
        className="grow"
        disabled={trigger.props.disabled === true}
        onPress={trigger.props.onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
      >
        {card}
      </Pressable>
    </PressableCardPressedContext.Provider>
  );
}

/** The card's text, on at most two lines. */
function PressableCardDescription(props: ComponentProps<typeof CardDescription>): ReactNode {
  return <CardDescription numberOfLines={2} {...props} />;
}

type PressableCardLabelProps = ComponentPropsWithRef<typeof View> & {
  /** The status a dot before the note reports; omit for a note with no dot. */
  tone?: StatusTone;
};

/**
 * The footer note, such as a count or an attention message, in small muted text on one line. Given a
 * `tone`, a `StatusIndicator` before it carries the status, so the note reads the same at any tone. A string
 * child is set in a Text.
 */
function PressableCardLabel({ tone, className, children, ...props }: PressableCardLabelProps): ReactNode {
  const textClass = useContext(TextClassContext);
  return (
    <TextClassContext.Provider value={cn(textClass, 'cn-pressable-card-label/text text-muted-foreground')}>
      <View className={cn('cn-pressable-card-label min-w-0 shrink flex-row items-center', className)} {...props}>
        {tone && <StatusIndicator tone={tone} />}
        {typeof children === 'string' || typeof children === 'number' ? (
          <Text numberOfLines={1} className="shrink">
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    </TextClassContext.Provider>
  );
}

/** A control inside the card, such as a `Switch`, which takes a press itself, so pressing it does not press the card. */
function PressableCardAction({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return <View className={cn('relative z-20', className)} {...props} />;
}

type PressableCardTriggerProps = ComponentProps<typeof Pressable>;

/**
 * The card's button, covering it under its content, so a screen reader and a keyboard reach the
 * card as one button; give it an `aria-label` saying what a press does. Pressing the card draws a hairline
 * inside its edge, and keyboard focus a wider ring.
 */
function PressableCardTrigger({
  className,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  ...props
}: PressableCardTriggerProps): ReactNode {
  const cardPressed = useContext(PressableCardPressedContext);
  const [pressed, setPressed] = useState(false);
  const focus = useFocusVisible();
  return (
    <Pressable
      role="button"
      className={cn(
        'cn-pressable-card-trigger absolute inset-0 -z-10',
        (pressed || cardPressed) && 'cn-pressable-card-trigger@hovered',
        focus.focusVisible && 'cn-pressable-card-trigger-focus-ring@focused',
        className,
      )}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      onFocus={(event) => {
        focus.onFocus(event);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.onBlur();
        onBlur?.(event);
      }}
      {...props}
    />
  );
}

export { PressableCard, PressableCardAction, PressableCardDescription, PressableCardLabel, PressableCardTrigger };
export type { PressableCardLabelProps, PressableCardTriggerProps };
