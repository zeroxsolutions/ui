import {
  Children,
  cloneElement,
  isValidElement,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { Platform, View, type KeyDownEvent } from 'react-native';
import { cn } from '../../lib/utils';
import { Separator } from '../../ui/separator';
import { Text } from '../../ui/text';

/** The props the toolbar reads and sets on a tool. */
interface FloatingToolbarToolProps {
  disabled?: boolean | null;
  focusable?: boolean;
  onFocus?: (event: unknown) => void;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** Whether `child` is a tool the keys move to: an element, but no rule, text or disabled control. */
function isTool(child: ReactNode): child is ReactElement<FloatingToolbarToolProps> {
  if (!isValidElement<FloatingToolbarToolProps>(child)) return false;
  return child.type !== Separator && child.type !== Text && child.props.disabled !== true;
}

const FLOATING_TOOLBAR_STEPS: Readonly<Record<string, (index: number, count: number) => number>> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/**
 * The floating tool palette of an editor canvas: a rounded card-colour bar with a hairline border and a shadow,
 * around the tools the caller composes. It is announced as a toolbar, so give it an `aria-label`. Where the platform
 * reports keys, the web and a hardware keyboard, the Left and Right arrows, Home and End move between its tools, its
 * direct children that are no Separator, Text or disabled control, and on the web it is one Tab stop, the tool
 * focused last. A caller's `onKeyDown` runs first, and one that calls `preventDefault` keeps the key from the
 * toolbar. Placement, such as `absolute bottom-3 self-center z-20`, is the caller's `className`.
 */
function FloatingToolbar({ className, children, onKeyDown, ...props }: ComponentProps<typeof View>): ReactNode {
  const tools = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const parts = Children.toArray(children);
  const count = parts.filter(isTool).length;
  const stop = Math.min(current, count - 1);
  let drawn = 0;

  const handleKeyDown = (event: KeyDownEvent): void => {
    onKeyDown?.(event);
    const { key, shiftKey, ctrlKey, altKey, metaKey } = event.nativeEvent;
    // A modifier with these keys is the platform's or the app's, not the toolbar's.
    if (event.isDefaultPrevented() || shiftKey || ctrlKey || altKey || metaKey || count === 0) return;
    const step = FLOATING_TOOLBAR_STEPS[key];
    if (!step) return;
    event.preventDefault();
    const next = step(stop, count);
    setCurrent(next);
    tools.current[next]?.focus();
  };

  return (
    <View
      role="toolbar"
      className={cn('cn-floating-toolbar bg-card/95 flex-row items-center gap-0.5 border px-1.5 py-1', className)}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {parts.map((part) => {
        if (!isTool(part)) return part;
        const index = drawn++;
        const { ref, onFocus, focusable } = part.props;
        return cloneElement(part, {
          ref: (tool) => {
            tools.current[index] = tool;
            if (typeof ref === 'function') ref(tool);
            else if (ref) ref.current = tool;
          },
          onFocus: (event) => {
            onFocus?.(event);
            setCurrent(index);
          },
          // Android gives no focus to a view that is not focusable, so there every tool stays a stop of its own.
          focusable: Platform.OS === 'web' ? index === stop : focusable,
        });
      })}
    </View>
  );
}

export { FloatingToolbar };
