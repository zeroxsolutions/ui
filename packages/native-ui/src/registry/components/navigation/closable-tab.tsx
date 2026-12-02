import {
  createContext,
  useContext,
  useRef,
  type ComponentProps,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { Pressable, View } from 'react-native';
import { XIcon } from '../../icons/lucide/x-icon';
import { iconTrigger, type IconHandle } from '../../lib/icon-motion';
import { cn } from '../../lib/utils';
import { Button } from '../../ui/button';
import { Icon } from '../../ui/icon';
import { Item, ItemTitle } from '../../ui/item';
import { UnsavedIndicator } from '../feedback/unsaved-indicator';

/** Whether the tab is active and dirty, which the web reads off the root's `data-active` and `data-dirty`. */
const ClosableTabContext = createContext({ active: false, dirty: false });

/** What a part reads with no strip above it: a value of its own, so no strip's value equals it. */
const OUTSIDE_STRIP = Symbol('outside ClosableTabList');

/** Set by the strip, so a trigger or a close button drawn outside one throws rather than reading as a tab of none. */
const ClosableTabListContext = createContext<true | typeof OUTSIDE_STRIP>(OUTSIDE_STRIP);

/** Throws, naming `part`, where no `ClosableTabList` is above it. */
function useClosableTabList(part: string): void {
  if (useContext(ClosableTabListContext) === OUTSIDE_STRIP) throw new Error(`${part} must be inside ClosableTabList`);
}

/**
 * The strip, a row of role `tablist`; name it with `aria-label`. A phone moves no keyboard focus along it, so it
 * holds the tabs and the role, where the web's also roves the focus and keeps it when a tab closes.
 */
function ClosableTabList({ className, ...props }: ComponentPropsWithRef<typeof View>): ReactNode {
  return (
    <ClosableTabListContext.Provider value>
      <View role="tablist" className={cn('cn-closable-tab-list flex-row items-center', className)} {...props} />
    </ClosableTabListContext.Provider>
  );
}

type ClosableTabProps = Omit<ComponentProps<typeof Item>, 'variant' | 'size'> & {
  /** The tab whose content is on show. */
  active?: boolean;
  /** The tab's content has unsaved changes. */
  dirty?: boolean;
};

/**
 * One tab of a strip, with a button that closes it: an outline extra-small Item as wide as its content. Compose the
 * parts with `ItemContent` and `ItemActions`, and place the tabs in a `ClosableTabList`:
 *
 *   <ClosableTabList aria-label="Open files">
 *     <ClosableTab active dirty>
 *       <ClosableTabTrigger onPress={show}>
 *         <ItemContent><ClosableTabTitle>page.tsx</ClosableTabTitle></ItemContent>
 *       </ClosableTabTrigger>
 *       <ItemActions><ClosableTabCloseButton aria-label="Close page.tsx" onPress={close} /></ItemActions>
 *     </ClosableTab>
 *   </ClosableTabList>
 */
function ClosableTab({ active = false, dirty = false, className, ...props }: ClosableTabProps): ReactNode {
  return (
    <ClosableTabContext.Provider value={{ active, dirty }}>
      <Item variant="outline" size="xs" className={cn('w-auto self-start', className)} {...props} />
    </ClosableTabContext.Provider>
  );
}

/**
 * The tab itself, a `Pressable` of role `tab` holding the tab's content; its `onPress` shows the tab's content. It is
 * selected while the root is `active`. The close button sits beside it, so a screen reader reaches both.
 * @throws {Error} outside a `ClosableTabList`
 */
function ClosableTabTrigger({ className, ...props }: ComponentProps<typeof Pressable>): ReactNode {
  useClosableTabList('ClosableTabTrigger');
  const { active } = useContext(ClosableTabContext);
  return (
    <Pressable
      role="tab"
      aria-selected={active}
      className={cn('flex-1 flex-row items-center self-stretch', className)}
      {...props}
    />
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
 * @throws {Error} outside a `ClosableTabList`
 */
function ClosableTabCloseButton({
  onPressIn,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children'>): ReactNode {
  useClosableTabList('ClosableTabCloseButton');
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

export { ClosableTab, ClosableTabList, ClosableTabTrigger, ClosableTabTitle, ClosableTabCloseButton };
export type { ClosableTabProps };
