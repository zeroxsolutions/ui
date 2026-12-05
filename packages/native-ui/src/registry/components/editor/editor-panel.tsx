import {
  Children,
  createContext,
  useCallback,
  useContext,
  useId,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { ScrollView, useWindowDimensions, View, type ViewProps } from 'react-native';
import { Portal } from '@rn-primitives/portal';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';
import { useEditorLayout } from '../../hooks/use-editor-layout';
import { KEEPS_CONTENT_FOCUS } from '../../lib/content-focus';
import { popoverPlacement } from '../../lib/editor-anchor';
import { createFamilyContext } from '../../lib/family-context';
import { cn } from '../../lib/utils';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '../../ui/drawer';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '../../ui/popover';
import { Text, TextClassContext } from '../../ui/text';
import { EditorKeyboardDock } from './editor-keyboard-dock';

/** How far below its anchor a panel that keeps the content's focus hangs on a tablet, as a popover does. */
const EDITOR_PANEL_ANCHOR_GAP = 4;

/**
 * How the panel is drawn: a modal sheet from the bottom, a popover at the anchor, or a panel that leaves the
 * content its focus.
 */
type EditorPanelMode = 'sheet' | 'popover' | 'beside';

/** What the root hands the parts drawn inside it. */
interface EditorPanelState {
  mode: EditorPanelMode;
  /** The `nativeID` of a panel's title where neither a sheet nor a popover names it. */
  titleId: string;
}

const [EditorPanelProvider, useEditorPanel] = createFamilyContext<EditorPanelState>('EditorPanel');

/** The values a panel's content keeps through a switch between a sheet and a popover, by the key it keeps each by. */
interface EditorPanelKept {
  values: Readonly<Record<string, unknown>>;
  keep(key: string, value: unknown): void;
}

const EditorPanelKeptContext = createContext<EditorPanelKept | null>(null);

interface EditorPanelProps {
  open: boolean;
  /** Called with false as the author dismisses the panel; the owner closes it by passing `open` false. */
  onOpenChange(open: boolean): void;
  /**
   * What the panel hangs from on a tablet, in window coordinates, such as the block or the caret a request names.
   * A tablet draws a panel with no anchor as a phone does.
   */
  anchor: ContentRect | null;
  /**
   * Whether the panel takes the focus as a modal dialog does. False leaves the caret in the content, for a menu
   * filtered by what the author types there: above the keyboard dock on a phone, at the anchor on a tablet.
   * Default: true.
   */
  holdsFocus?: boolean;
  /** The `name` of the PortalHost to draw in, when it is not the app's own. */
  portalHost?: string;
  /** The panel's EditorPanelHeader, first, then what it holds, which scrolls in a popover the window cuts short. */
  children?: ReactNode;
}

/**
 * One of the editor's panels, such as the link or the colours, drawn as the window's size asks: a modal sheet from
 * the bottom on a phone, a popover hanging from `anchor` on a tablet. Its owner holds `open`. Its content draws in
 * the app's PortalHost, so a family part has its root's context provided again inside it. A sheet and a popover
 * are different trees, so a turn of the window remounts the content: a value it keeps through
 * `useEditorPanelState` lives here until the panel closes.
 */
function EditorPanel({
  open,
  onOpenChange,
  anchor,
  holdsFocus = true,
  portalHost,
  children,
}: EditorPanelProps): ReactNode {
  const { size } = useEditorLayout();
  const titleId = useId();
  const [values, setValues] = useState<Readonly<Record<string, unknown>>>({});
  const [shown, setShown] = useState(open);
  if (shown !== open) {
    setShown(open);
    if (!open) setValues({});
  }
  const keep = useCallback((key: string, value: unknown) => setValues((held) => ({ ...held, [key]: value })), []);

  const onTablet = size === 'tablet' && anchor !== null;
  const mode: EditorPanelMode = !holdsFocus ? 'beside' : onTablet ? 'popover' : 'sheet';
  const provide = (node: ReactNode) => (
    <EditorPanelProvider value={{ mode, titleId }}>
      <EditorPanelKeptContext.Provider value={{ values, keep }}>{node}</EditorPanelKeptContext.Provider>
    </EditorPanelProvider>
  );
  const content = provide(children);

  if (mode === 'sheet') {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent portalHost={portalHost}>
          {content}
          <EditorPanelKeyboardRoom />
        </DrawerContent>
      </Drawer>
    );
  }
  if (mode === 'popover' && anchor !== null) {
    const [header, ...body] = Children.toArray(children);
    return (
      <EditorPanelPopover
        open={open}
        onOpenChange={onOpenChange}
        anchor={anchor}
        portalHost={portalHost}
        header={provide(header)}
      >
        {provide(body)}
      </EditorPanelPopover>
    );
  }
  if (!open) return null;
  return (
    <EditorPanelBeside anchor={onTablet ? anchor : null} titleId={titleId} portalHost={portalHost}>
      {content}
    </EditorPanelBeside>
  );
}

/**
 * The room a sheet leaves under its content for the keyboard, which would otherwise cover the field the author
 * types in: the sheet is attached to the bottom of the screen, where the keyboard rises.
 */
function EditorPanelKeyboardRoom(): ReactNode {
  // Deprecated in Reanimated 4 for react-native-keyboard-controller, which would be a new native dependency.
  const keyboard = useAnimatedKeyboard();
  const room = useAnimatedStyle(() => ({ height: keyboard.height.value }));
  return <Animated.View style={room} />;
}

interface EditorPanelPopoverProps extends Required<Pick<EditorPanelProps, 'open' | 'onOpenChange'>> {
  anchor: ContentRect;
  portalHost?: string;
  /** The EditorPanelHeader, which stays put above what scrolls. */
  header: ReactNode;
  /** What the panel holds below its header, which scrolls in the room the window leaves. */
  children: ReactNode;
}

/**
 * The most any style's popover box adds around what it holds: its padding and a 1px edge, top and bottom, and the
 * gap under its header. A box that pads less is capped a little short, never past the window's inset.
 */
const EDITOR_PANEL_POPOVER_CHROME = 2 * (16 + 1) + 16;

/**
 * The panel as a popover at `anchor`. The Popover opens beside a trigger it measures, so an empty trigger that takes
 * no touch is laid at the anchor in the PortalHost, which fills the screen. A moved anchor draws a new popover, which
 * closes the one at the old anchor and opens at the new one. It opens on the side `popoverPlacement` picks once its
 * height is measured, and stays inside the window: its header stays put, and what it holds scrolls in the room
 * left.
 */
function EditorPanelPopover({
  open,
  onOpenChange,
  anchor,
  portalHost,
  header,
  children,
}: EditorPanelPopoverProps): ReactNode {
  const name = useId();
  const window = useWindowDimensions();
  const [headerHeight, setHeaderHeight] = useState(0);
  const [body, setBody] = useState<number | null>(null);
  const placement = popoverPlacement(
    anchor,
    window,
    body === null ? null : EDITOR_PANEL_POPOVER_CHROME + headerHeight + body,
  );
  const at = `${anchor.x},${anchor.y},${anchor.width},${anchor.height}`;
  return (
    <Portal name={`editor-panel-${name}`} hostName={portalHost}>
      {/* The window's origin: the Popover's own view sits in the flow where the PortalHost is, below the screen. */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'box-none' }}>
        <Popover key={at} open={open} onOpenChange={onOpenChange}>
          <PopoverTrigger
            accessible={false}
            aria-hidden
            style={{
              position: 'absolute',
              left: anchor.x,
              top: anchor.y,
              width: anchor.width,
              height: anchor.height,
              pointerEvents: 'none',
            }}
          />
          <PopoverContent portalHost={portalHost} align="start" side={placement.side}>
            <View onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>{header}</View>
            <ScrollView
              style={{ maxHeight: Math.max(placement.maxHeight - EDITOR_PANEL_POPOVER_CHROME - headerHeight, 0) }}
              onContentSizeChange={(_, height) => setBody(height)}
            >
              {children}
            </ScrollView>
          </PopoverContent>
        </Popover>
      </View>
    </Portal>
  );
}

interface EditorPanelBesideProps {
  /** Where it hangs on a tablet; null on a phone, where it rides above the keyboard dock. */
  anchor: ContentRect | null;
  titleId: string;
  portalHost?: string;
  children: ReactNode;
}

/**
 * The panel that leaves the content its focus: a dialog that is not modal, drawn as a popover's surface and moving
 * no focus as it opens. A press on it keeps the content's focus on the web, as the toolbar's does, so the author
 * keeps typing into the content.
 */
function EditorPanelBeside({ anchor, titleId, portalHost, children }: EditorPanelBesideProps): ReactNode {
  const name = useId();
  const surface = (
    <TextClassContext.Provider value="cn-popover-content/text">
      <View role="dialog" aria-labelledby={titleId} className="cn-popover-content" {...KEEPS_CONTENT_FOCUS}>
        {children}
      </View>
    </TextClassContext.Provider>
  );
  if (anchor === null) return <EditorKeyboardDock portalHost={portalHost}>{surface}</EditorKeyboardDock>;
  return (
    <Portal name={`editor-panel-${name}`} hostName={portalHost}>
      <View
        style={{
          position: 'absolute',
          left: anchor.x,
          top: anchor.y + anchor.height + EDITOR_PANEL_ANCHOR_GAP,
        }}
      >
        {surface}
      </View>
    </Portal>
  );
}

type EditorPanelHeaderProps = ViewProps;

/** The top of a panel, holding its EditorPanelTitle, drawn as the sheet's or the popover's header. */
function EditorPanelHeader({ className, ...props }: EditorPanelHeaderProps): ReactNode {
  const { mode } = useEditorPanel('EditorPanelHeader');
  const textClass = useContext(TextClassContext);
  if (mode === 'sheet') return <DrawerHeader className={className} {...props} />;
  if (mode === 'popover') return <PopoverHeader className={className} {...props} />;
  return (
    <TextClassContext.Provider value={cn(textClass, 'cn-popover-header/text')}>
      <View className={cn('cn-popover-header', className)} {...props} />
    </TextClassContext.Provider>
  );
}

type EditorPanelTitleProps = ComponentPropsWithRef<typeof Text>;

/** The panel's heading, which names it to a screen reader as the sheet's or the popover's title does. */
function EditorPanelTitle({ className, ...props }: EditorPanelTitleProps): ReactNode {
  const { mode, titleId } = useEditorPanel('EditorPanelTitle');
  if (mode === 'sheet') return <DrawerTitle className={className} {...props} />;
  if (mode === 'popover') return <PopoverTitle className={className} {...props} />;
  return <Text role="heading" nativeID={titleId} className={cn('cn-popover-title/text', className)} {...props} />;
}

/**
 * A value a panel's content keeps while the panel is open, such as a typed address, which outlives the remount a
 * switch between a sheet and a popover makes. `key` names it among the panel's values; a new key, as for a panel
 * retargeted to another link, starts again from `initial`. Outside an EditorPanel it is the component's own state.
 */
function useEditorPanelState<T>(key: string, initial: T): [T, (next: T) => void] {
  const kept = useContext(EditorPanelKeptContext);
  const [own, setOwn] = useState<{ key: string; value: T }>({ key, value: initial });
  if (kept === null) {
    return [own.key === key ? own.value : initial, (next) => setOwn({ key, value: next })];
  }
  const value = Object.hasOwn(kept.values, key) ? (kept.values[key] as T) : initial;
  return [value, (next) => kept.keep(key, next)];
}

/** Whether the component calling it is drawn inside an EditorPanel, whose header names what it holds. */
function useEditorPanelAround(): boolean {
  return useContext(EditorPanelKeptContext) !== null;
}

export { EditorPanel, EditorPanelHeader, EditorPanelTitle, useEditorPanelAround, useEditorPanelState };
export type { EditorPanelHeaderProps, EditorPanelProps, EditorPanelTitleProps };
