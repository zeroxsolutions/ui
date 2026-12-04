import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode, type RefObject } from 'react';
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
  /** Called once the panel's action has run, which closes the panel. */
  onDone(): void;
  /** What a menu panel says while it offers nothing, in place of the host's words. */
  emptyText?: string;
  /** A menu panel's list's accessible name, in place of its default. */
  label?: string;
}

/** How one panel is drawn: its title in the host's words, its content, and whether it takes the focus. */
interface EditorPanelsRow {
  title(words: ProfileEditorMessages): string;
  content: ComponentType<EditorPanelsContentProps>;
  /** False for a menu the author filters by typing in the content, which keeps the caret there. Default: true. */
  holdsFocus?: boolean;
}

/** The link panel on the link a `link` request names, or else on the link at the caret. */
function EditorPanelsLink({ bridge, messages, onDone }: EditorPanelsContentProps): ReactNode {
  const href = bridge.request?.type === 'link' ? bridge.request.href : (bridge.snapshot?.link.href ?? null);
  return <LinkPanel bridge={bridge} messages={messages} href={href} onDone={onDone} />;
}

/** The panels by name. Each row's content loads as its panel first opens. */
const EDITOR_PANELS_BY_NAME: Partial<Record<EditorPanelName, EditorPanelsRow>> = {
  slash: {
    title: (words) => words.slashSearch,
    content: lazy(() => import('./editor-slash-menu').then(({ EditorSlashMenu }) => ({ default: EditorSlashMenu }))),
    holdsFocus: false,
  },
  'block-menu': {
    title: (words) => words.blockActions,
    content: lazy(() => import('./editor-block-menu').then(({ EditorBlockMenu }) => ({ default: EditorBlockMenu }))),
  },
  'block-type': { title: (words) => words.blockType, content: BlockTypePanel },
  align: { title: (words) => words.layout.textAlign, content: AlignPanel },
  color: { title: (words) => words.layout.textColor, content: ColorPanel },
  link: { title: (words) => words.link, content: EditorPanelsLink },
  layout: {
    title: (words) => words.blockSettings,
    content: lazy(() => import('./layout-panel').then(({ LayoutPanel }) => ({ default: LayoutPanel }))),
  },
  upload: {
    title: (words) => words.uploads.upload,
    content: lazy(() => import('./upload-panel').then(({ UploadPanel }) => ({ default: UploadPanel }))),
  },
  address: {
    title: (words) => words.uploads.link,
    content: lazy(() => import('./address-panel').then(({ AddressPanel }) => ({ default: AddressPanel }))),
  },
  variable: {
    title: (words) => words.variable,
    content: lazy(() => import('./variable-menu').then(({ VariableMenu }) => ({ default: VariableMenu }))),
    holdsFocus: false,
  },
  presets: {
    title: (words) => words.presetsGroup,
    content: lazy(() =>
      import('./editor-presets-panel').then(({ EditorPresetsPanel }) => ({ default: EditorPresetsPanel })),
    ),
  },
};

/** The panel each request of the content opens; a request with no row opens none, as `slash-closed`. */
const EDITOR_PANELS_BY_REQUEST: Partial<Record<ChromeRequest['type'], EditorPanelName>> = {
  slash: 'slash',
  link: 'link',
  'block-menu': 'block-menu',
};

/**
 * The panels a toolbar's key opens for what a request of the content stands for, by that request's type: each hangs
 * from the request's rect, not the key. A `block-toolbar` request opens nothing by itself, so typing goes on as the
 * caret enters a block; its key does.
 */
const EDITOR_PANELS_SERVING: Partial<Record<EditorPanelName, ChromeRequest['type']>> = {
  layout: 'block-toolbar',
};

/**
 * Where the content sits in the window. On the web the content draws in the page, so the rects it reports are
 * already the window's.
 */
const EDITOR_PANELS_PAGE_ORIGIN: LayoutRectangle = { x: 0, y: 0, width: 0, height: 0 };

/**
 * How long a request's panel waits for the content to be measured before it opens with no anchor, as a sheet, so
 * a measure that goes unanswered does not keep the panel shut.
 */
const EDITOR_PANELS_MEASURE_DEADLINE_MS = 250;

/** A panel drawn, by its name, at its anchor in the window. */
interface EditorPanelsShown {
  name: EditorPanelName;
  anchor: ContentRect | null;
}

const sameAnchor = (a: ContentRect | null, b: ContentRect | null): boolean =>
  a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/**
 * The layout of `contentView` in the window as `request` arrived: undefined while it is measured, null where it
 * cannot be, as with no view or no answer by the deadline.
 */
function useEditorPanelsContentLayout(
  request: ChromeRequest | null,
  contentView: RefObject<View | null>,
): LayoutRectangle | null | undefined {
  const [measured, setMeasured] = useState<{ request: ChromeRequest; layout: LayoutRectangle | null } | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web' || request === null) return;
    let answered = false;
    const answer = (layout: LayoutRectangle | null) => {
      if (answered) return;
      answered = true;
      setMeasured({ request, layout });
    };
    const deadline = setTimeout(
      () => answer(null),
      contentView.current === null ? 0 : EDITOR_PANELS_MEASURE_DEADLINE_MS,
    );
    contentView.current?.measureInWindow((x, y, width, height) => answer({ x, y, width, height }));
    return () => {
      answered = true;
      clearTimeout(deadline);
    };
  }, [request, contentView]);
  if (request === null) return null;
  if (Platform.OS === 'web') return EDITOR_PANELS_PAGE_ORIGIN;
  return measured?.request === request ? measured.layout : undefined;
}

interface EditorPanelsProps {
  /** The editor whose panels these are. */
  bridge: EditorBridge;
  /** The host's words, over the English. */
  messages?: Partial<ProfileEditorMessages>;
  /** The panel the chrome opened, such as the one a toolbar's key names; a request of the content opens over it. */
  open: EditorPanelName | null;
  /** Where the panel `open` names hangs on a tablet, in window coordinates, such as the key that opened it. */
  anchor: ContentRect | null;
  /** Called with null as the panel shown closes. */
  onOpenChange(panel: EditorPanelName | null): void;
  /** The view the content draws in, which a request's rect is measured from. */
  contentView: RefObject<View | null>;
  /** The panels these draw, such as only `slash` for a family's slash menu part. Default: every one. */
  panels?: readonly EditorPanelName[];
  /** What a menu panel says while it offers nothing, in place of the host's words. */
  emptyText?: string;
  /** A menu panel's list's accessible name, in place of its default. */
  label?: string;
}

/**
 * The editor's panels: the one the content's `bridge.request` names, else `open`, each an `EditorPanel` titled in
 * the host's words. A request's panel hangs from the box the request names on a tablet, and opens once the
 * content's place in the window is measured, `open` staying shown meanwhile; `open` hangs from `anchor`, or, for a
 * panel that serves the open request, such as the layout panel a block's toolbar request stands for, from the
 * request's box once the content is measured. The author's dismissal, and a panel's `onDone`, call
 * `onOpenChange(null)` and dismiss the request whose panel it is; a request the panel only serves stays open. After
 * `onDone` a panel that holds the focus gives it back to the content, which takes the caret again. A closing panel is
 * drawn until its motion ends.
 */
function EditorPanels({
  bridge,
  messages,
  open,
  anchor,
  onOpenChange,
  contentView,
  panels,
  emptyText,
  label,
}: EditorPanelsProps): ReactNode {
  const { request } = bridge;
  const drawn = (name: EditorPanelName | undefined): name is EditorPanelName =>
    name !== undefined && (panels === undefined || panels.includes(name));
  const named = request === null ? undefined : EDITOR_PANELS_BY_REQUEST[request.type];
  const requested = drawn(named) ? named : undefined;
  const asked =
    requested !== undefined && EDITOR_PANELS_BY_NAME[requested] !== undefined && request !== null && 'rect' in request
      ? { name: requested, rect: request.rect }
      : null;
  const served =
    open !== null && request !== null && EDITOR_PANELS_SERVING[open] === request.type && 'rect' in request
      ? request
      : null;
  const layout = useEditorPanelsContentLayout(asked === null ? served : request, contentView);

  let shown: EditorPanelsShown | null = null;
  if (asked !== null && layout !== undefined) {
    shown = { name: asked.name, anchor: layout === null ? null : anchorOf(asked.rect, layout) };
  } else if (asked === null && served !== null && open !== null && drawn(open)) {
    if (layout !== undefined) shown = { name: open, anchor: layout === null ? null : anchorOf(served.rect, layout) };
  } else if (open !== null && drawn(open)) {
    shown = { name: open, anchor };
  }
  const [held, setHeld] = useState(shown);
  if (shown !== null && (held?.name !== shown.name || !sameAnchor(held.anchor, shown.anchor))) setHeld(shown);
  const panel = shown ?? held;
  const row = panel === null ? undefined : EDITOR_PANELS_BY_NAME[panel.name];
  if (panel === null || row === undefined) return null;

  const close = () => {
    if (requested !== undefined) bridge.dismissRequest();
    onOpenChange(null);
  };
  const done = () => {
    close();
    if (row.holdsFocus !== false) bridge.run('focus');
  };
  const Content = row.content;
  return (
    <EditorPanel
      key={panel.name}
      open={shown !== null}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      anchor={panel.anchor}
      holdsFocus={row.holdsFocus}
    >
      <EditorPanelHeader>
        <EditorPanelTitle>{row.title(editorWordsOf(messages))}</EditorPanelTitle>
      </EditorPanelHeader>
      <Suspense fallback={null}>
        <Content bridge={bridge} messages={messages} onDone={done} emptyText={emptyText} label={label} />
      </Suspense>
    </EditorPanel>
  );
}

export { EditorPanels };
export type { EditorPanelsContentProps, EditorPanelsProps };
