import { Suspense, useEffect, useState, type ComponentType, type ReactNode, type RefObject } from 'react';
import { Platform, type LayoutRectangle, type View } from 'react-native';
import type { ChromeRequest, ContentRect } from '@/components/editor/web/editor/native/protocol';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { anchorOf } from '../../lib/editor-anchor';
import type { EditorBridge, EditorPanelName } from '../../lib/editor-bridge';
import { editorWordsOf } from '../../lib/editor-words';
import { AlignPanel } from './align-panel';
import { BlockTypePanel } from './block-type-panel';
import { ColorPanel } from './color-panel';
import { EditorPanel, EditorPanelHeader, EditorPanelTitle } from './editor-panel';
import { LinkPanel } from './link-panel';

/** What every panel's content is given. */
interface EditorPanelsContentProps {
  /** The editor the panel reads and runs its commands in. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
}

/** How one panel is drawn: its title in the host's words, its content, and whether it takes the focus. */
interface EditorPanelsRow {
  title(words: ProfileEditorMessages): string;
  content: ComponentType<EditorPanelsContentProps>;
  /** False for a menu the author filters by typing in the content, which keeps the caret there. Default: true. */
  holdsFocus?: boolean;
}

/** The link panel on the link a `link` request names, or else on the link at the caret. */
function EditorPanelsLink({ bridge, messages }: EditorPanelsContentProps): ReactNode {
  const href = bridge.request?.type === 'link' ? bridge.request.href : (bridge.snapshot?.link.href ?? null);
  return <LinkPanel bridge={bridge} messages={messages} href={href} />;
}

/** The panels by name; a name with no row opens nothing. */
const EDITOR_PANELS_BY_NAME: Partial<Record<EditorPanelName, EditorPanelsRow>> = {
  'block-type': { title: (words) => words.blockType, content: BlockTypePanel },
  align: { title: (words) => words.layout.textAlign, content: AlignPanel },
  color: { title: (words) => words.layout.textColor, content: ColorPanel },
  link: { title: (words) => words.link, content: EditorPanelsLink },
};

/** The panel each request of the content opens; a request with no row opens none, as `slash-closed`. */
const EDITOR_PANELS_BY_REQUEST: Partial<Record<ChromeRequest['type'], EditorPanelName>> = {
  slash: 'slash',
  link: 'link',
};

/**
 * Where the content sits in the window. On the web the content draws in the page, so the rects it reports are
 * already the window's.
 */
const EDITOR_PANELS_PAGE_ORIGIN: LayoutRectangle = { x: 0, y: 0, width: 0, height: 0 };

/** A panel drawn, by its name, at its anchor in the window. */
interface EditorPanelsShown {
  name: EditorPanelName;
  anchor: ContentRect | null;
}

const sameAnchor = (a: ContentRect | null, b: ContentRect | null): boolean =>
  a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/**
 * The layout of `contentView` in the window as `request` arrived, null until it is measured, or for no request.
 */
function useEditorPanelsContentLayout(
  request: ChromeRequest | null,
  contentView: RefObject<View | null>,
): LayoutRectangle | null {
  const [measured, setMeasured] = useState<{ request: ChromeRequest; layout: LayoutRectangle } | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web' || request === null) return;
    contentView.current?.measureInWindow((x, y, width, height) =>
      setMeasured({ request, layout: { x, y, width, height } }),
    );
  }, [request, contentView]);
  if (request === null) return null;
  if (Platform.OS === 'web') return EDITOR_PANELS_PAGE_ORIGIN;
  return measured?.request === request ? measured.layout : null;
}

interface EditorPanelsProps {
  /** The editor whose panels these are. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** The panel the chrome opened, such as the one a toolbar's key names; a request of the content opens over it. */
  open: EditorPanelName | null;
  /** Called with null as the author closes the panel shown. */
  onOpenChange(panel: EditorPanelName | null): void;
  /** The view the content draws in, which a request's rect is measured from. */
  contentView: RefObject<View | null>;
}

/**
 * The editor's panels: the one the content's `bridge.request` names, else `open`, each an `EditorPanel` titled in
 * the host's words. A request's panel hangs from the box the request names on a tablet, and opens once the
 * content's place in the window is measured. Closing it dismisses the request and calls `onOpenChange(null)`; a
 * panel never closes itself. A closing panel is drawn until its motion ends.
 */
function EditorPanels({ bridge, messages, open, onOpenChange, contentView }: EditorPanelsProps): ReactNode {
  const { request } = bridge;
  const requested = request === null ? undefined : EDITOR_PANELS_BY_REQUEST[request.type];
  const asked =
    requested !== undefined && EDITOR_PANELS_BY_NAME[requested] !== undefined && request !== null && 'rect' in request
      ? { name: requested, rect: request.rect }
      : null;
  const layout = useEditorPanelsContentLayout(asked === null ? null : request, contentView);

  let shown: EditorPanelsShown | null = null;
  if (asked !== null) {
    if (layout !== null) shown = { name: asked.name, anchor: anchorOf(asked.rect, layout) };
  } else if (open !== null) {
    shown = { name: open, anchor: null };
  }
  const [held, setHeld] = useState(shown);
  if (shown !== null && (held?.name !== shown.name || !sameAnchor(held.anchor, shown.anchor))) setHeld(shown);
  const panel = shown ?? held;
  const row = panel === null ? undefined : EDITOR_PANELS_BY_NAME[panel.name];
  if (panel === null || row === undefined) return null;

  const close = (next: boolean) => {
    if (next) return;
    if (asked !== null) bridge.dismissRequest();
    onOpenChange(null);
  };
  const Content = row.content;
  return (
    <EditorPanel
      key={panel.name}
      open={shown !== null}
      onOpenChange={close}
      anchor={panel.anchor}
      holdsFocus={row.holdsFocus}
    >
      <EditorPanelHeader>
        <EditorPanelTitle>{row.title(editorWordsOf(messages))}</EditorPanelTitle>
      </EditorPanelHeader>
      <Suspense fallback={null}>
        <Content bridge={bridge} messages={messages} />
      </Suspense>
    </EditorPanel>
  );
}

export { EditorPanels };
export type { EditorPanelsContentProps, EditorPanelsProps };
