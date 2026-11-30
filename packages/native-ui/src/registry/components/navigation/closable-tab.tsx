import { createContext, useContext, useRef, type ComponentProps, type ReactNode } from 'react';
import { XIcon } from '../../icons/lucide/x-icon';
import { iconTrigger, type IconHandle } from '../../lib/icon-motion';
import { cn } from '../../lib/utils';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { Item, ItemTitle } from '../../ui/item';
import { UnsavedIndicator } from '../feedback/unsaved-indicator';

/** Whether the tab is active and dirty, which the web reads off the root's `data-active` and `data-dirty`. */
const ClosableTabContext = createContext({ active: false, dirty: false });

type ClosableTabProps = Omit<ComponentProps<typeof Item>, 'variant' | 'size'> & {
  /** The tab whose content is on show. */
  active?: boolean;
  /** The tab's content has unsaved changes. */
  dirty?: boolean;
};

/**
 * One tab of a strip, with a button that closes it: an outline extra-small Item as wide as its content. Compose the
 * parts inside `ItemContent` and `ItemActions`:
 *
 *   <ClosableTab active dirty>
 *     <ItemContent><ClosableTabTitle>page.tsx</ClosableTabTitle></ItemContent>
 *     <ItemActions><ClosableTabCloseButton aria-label="Close page.tsx" onPress={close} /></ItemActions>
 *   </ClosableTab>
 */
function ClosableTab({ active = false, dirty = false, className, ...props }: ClosableTabProps): ReactNode {
  return (
    <ClosableTabContext.Provider value={{ active, dirty }}>
      <Item variant="outline" size="xs" className={cn('w-auto self-start', className)} {...props} />
    </ClosableTabContext.Provider>
  );
}

/** The tab's name, muted until its tab is active. */
function ClosableTabTitle({ className, ...props }: ComponentProps<typeof ItemTitle>): ReactNode {
  const { active } = useContext(ClosableTabContext);
  return (
    <ItemTitle
      className={cn('cn-closable-tab-title/text', active && 'cn-closable-tab-title/text@selected', className)}
      {...props}
    />
  );
}

/**
 * The tab's trailing close control, a ghost extra-small icon Button named "Close" unless an `aria-label` is
 * given. Its X shows at all times, since a phone has no hover to reveal it; on a dirty tab that is not active,
 * the unsaved dot sits before it, where the web shows the dot in the X's place until the tab is hovered. A press
 * goes to the innermost pressable alone, so closing a tab does not also activate it. The X plays when the button
 * is pressed in or focused, after a caller's own `onPressIn` and `onFocus`.
 */
function ClosableTabCloseButton({
  onPressIn,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children'>): ReactNode {
  const { active, dirty } = useContext(ClosableTabContext);
  const icon = useRef<IconHandle>(null);
  return (
    <>
      {dirty && !active && <UnsavedIndicator />}
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Close"
        {...iconTrigger([icon], { onPressIn, onFocus })}
        {...props}
      >
        <Icon as={XIcon} ref={icon} />
      </Button>
    </>
  );
}

export { ClosableTab, ClosableTabTitle, ClosableTabCloseButton };
export type { ClosableTabProps };
