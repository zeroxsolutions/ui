import { PortalHost } from '@rn-primitives/portal';
import { act, render, screen, userEvent, within } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import type { ContentSnapshot, MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { ChromeRequest, ContentRect } from '@/components/editor/web/editor/native/protocol';
import type { EditorBridge, EditorContentHandle, EditorContentProps } from '../../lib/editor-bridge';
import { EMPTY_SNAPSHOT_FIELDS } from '../../lib/editor-bridge.testing';
import { AppScreen, catchBackPress, measureAt, windowOf } from '../../ui/overlay.testing';
import { Text } from '../../ui/text';
import {
  DocumentEditor,
  DocumentEditorBlockMenu,
  DocumentEditorContent,
  DocumentEditorSlashMenu,
  DocumentEditorToolbar,
} from './document-editor';

/**
 * Jest runs no Reanimated frame into the props a query reads, so an overlay that fades in is still hidden to a
 * query that leaves hidden elements out.
 */
const FADING_IN = { includeHiddenElements: true } as const;

/** What the fake content was last given, and the commands it ran. */
const mockContent: { props: EditorContentProps | null; runs: unknown[][]; register(): void } = {
  props: null,
  runs: [],
  register: () => undefined,
};

/** The editor's bridge as the root last rendered with it. */
const mockBridge: { current: EditorBridge | null } = { current: null };

// Jest draws a DOM component as a WebView with no page in it; the fake stands where the content's page would.
jest.mock('./editor-content', () => {
  const { useImperativeHandle, useState } = jest.requireActual<typeof import('react')>('react');
  function FakeEditorContent(props: EditorContentProps): null {
    const [registered, setRegistered] = useState(false);
    mockContent.props = props;
    mockContent.register = () => setRegistered(true);
    useImperativeHandle(
      props.ref,
      () =>
        registered
          ? {
              run: (...args) => void mockContent.runs.push(args),
              uploadProgress: () => undefined,
              uploadSettled: () => undefined,
            }
          : ({} as EditorContentHandle),
      [registered],
    );
    return null;
  }
  return { __esModule: true, default: FakeEditorContent };
});

// The real bridge, kept where the spec can read the request it holds.
jest.mock('../../lib/editor-bridge', () => {
  const actual = jest.requireActual<typeof import('../../lib/editor-bridge')>('../../lib/editor-bridge');
  return {
    ...actual,
    useEditorBridge: (...args: Parameters<typeof actual.useEditorBridge>) => {
      const bridge = actual.useEditorBridge(...args);
      mockBridge.current = bridge;
      return bridge;
    },
  };
});

const item = (id: string, label: string, state: Partial<MenuItemSnapshot> = {}): MenuItemSnapshot => ({
  id,
  label,
  keywords: [],
  can: true,
  ...state,
});

/** A focused empty paragraph, whose toolbar holds Bold, the colour key and the link key. */
const SNAPSHOT: ContentSnapshot = {
  revision: 1,
  doc: { type: 'doc', content: [{ type: 'paragraph' }] },
  deltas: [],
  selection: { from: 1, to: 1, empty: true },
  focused: true,
  active: {},
  can: {},
  toolbarItems: [item('bold', 'Bold', { active: false }), item('color', 'Text color'), item('link', 'Link')],
  link: { href: null },
  ...EMPTY_SNAPSHOT_FIELDS,
};

/** What the content asks for as the author opens Link on a word near the top of the document. */
const LINK_REQUEST: ChromeRequest = {
  type: 'link',
  href: null,
  target: 'text',
  problems: null,
  rect: { x: 12, y: 40, width: 30, height: 18 },
};

/** What the content asks for as the author types `/` at the top of the document. */
const SLASH_REQUEST: ChromeRequest = { type: 'slash', query: '', rect: { x: 12, y: 40, width: 1, height: 18 } };

/** A focused empty paragraph after a typed `/`, whose slash menu offers two basic blocks and an advanced one. */
const SLASH_SNAPSHOT: ContentSnapshot = {
  ...SNAPSHOT,
  slashItems: [
    item('h1', 'Heading 1', { group: 'Basic', description: 'A big section heading' }),
    item('blockquote', 'Quote', { group: 'Basic' }),
    item('table', 'Table', { group: 'Advanced' }),
  ],
};

/** What the content asks for as the author taps the grip of the document's first block. */
const BLOCK_MENU_REQUEST: ChromeRequest = { type: 'block-menu', pos: 0, rect: { x: 4, y: 40, width: 24, height: 24 } };

/** The first of two paragraphs, picked by its grip: it can move down, and not up. */
const BLOCK_MENU_SNAPSHOT: ContentSnapshot = {
  ...SNAPSHOT,
  blockMenu: [
    item('turn-into-text', 'Text', { group: 'Turn into', active: true }),
    item('turn-into-heading-1', 'Heading 1', { group: 'Turn into', active: false }),
    item('duplicate', 'Duplicate'),
    item('move-up', 'Move up', { can: false }),
    item('move-down', 'Move down'),
    item('delete', 'Delete', { destructive: true, separatorBefore: true }),
  ],
};

/** The caret in a table near the top of the document, whose toolbar holds the Block settings key. */
const TABLE_SNAPSHOT: ContentSnapshot = {
  ...SNAPSHOT,
  toolbarItems: [...SNAPSHOT.toolbarItems, item('layout', 'Block settings')],
  layout: {
    pos: 8,
    type: 'table',
    kind: 'table',
    rect: { x: 0, y: 60, width: 343, height: 80 },
    table: { columnWidths: null },
  },
  can: { 'setTableLayout:reset': true },
};

/** The caret in a section's paragraph, whose toolbar holds the Block settings key. */
const SECTION_SNAPSHOT: ContentSnapshot = {
  ...SNAPSHOT,
  toolbarItems: [...SNAPSHOT.toolbarItems, item('layout', 'Block settings')],
  layout: { pos: 0, type: 'section', kind: 'section', rect: { x: 0, y: 0, width: 343, height: 120 }, section: {} },
  can: { 'setSectionLayout:padding:large': true },
};

/** A focused paragraph of a document whose features hold presets, so its toolbar holds the Presets key. */
const PRESETS_SNAPSHOT: ContentSnapshot = {
  ...SNAPSHOT,
  toolbarItems: [...SNAPSHOT.toolbarItems, item('presets', 'Presets')],
  presets: [{ id: 'faq', label: 'FAQ', description: 'Questions that open to their answers', keywords: [], can: true }],
};

/** Where a device lays the content out in the window. */
const CONTENT: ContentRect = { x: 16, y: 220, width: 343, height: 400 };
/** Where a device lays the toolbar's colour key out in the window. */
const COLOR_KEY: ContentRect = { x: 400, y: 700, width: 32, height: 32 };
/** Where a device lays the toolbar's presets key out in the window. */
const PRESETS_KEY: ContentRect = { x: 440, y: 700, width: 32, height: 32 };

/** Readies the fake content, registers its handle and sends `snapshot`. */
async function load(snapshot: ContentSnapshot = SNAPSHOT): Promise<void> {
  const content = mockContent.props;
  if (content === null) throw new Error('The content is not drawn');
  await act(async () => content.onContentReady());
  await act(async () => mockContent.register());
  await act(async () => mockContent.props?.onSnapshot(snapshot));
}

/** An app's screen: the editor, then the PortalHost its docked toolbar and panels draw in. */
function EditorScreen({ children }: { children?: React.ReactNode }): React.JSX.Element {
  return (
    <>
      <AppScreen />
      {children ?? <DocumentEditor testID="editor" />}
      <View testID="screen">
        <PortalHost />
      </View>
    </>
  );
}

type Host = ReturnType<typeof screen.getByText>;

/** The view announced as a dialog around `node`, or null where none is. */
function dialogAround(node: Host): Host | null {
  for (let around = node.parent; around !== null; around = around.parent) {
    if (around.props.role === 'dialog') return around;
  }
  return null;
}

/** The views the PortalHost lays out over `rect` in the window, as the empty view a popover hangs from. */
function viewsOver(rect: ContentRect, from: Host | null = screen.getByTestId('screen')): Host[] {
  if (!from) return [];
  const below = from.children.flatMap((child) => (typeof child === 'string' ? [] : viewsOver(rect, child)));
  const style = StyleSheet.flatten(from.props.style) ?? {};
  const over =
    style.position === 'absolute' &&
    style.left === rect.x &&
    style.top === rect.y &&
    style.width === rect.width &&
    style.height === rect.height;
  return over ? [from, ...below] : below;
}

describe('DocumentEditor', () => {
  beforeEach(() => {
    mockContent.props = null;
    mockContent.runs = [];
    mockBridge.current = null;
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    // Jest lays nothing out; a device reports where the content and the colour key sit in the window.
    jest
      .spyOn(
        View.prototype as unknown as {
          measureInWindow(this: { props?: Record<string, unknown> }, callback: (...args: number[]) => void): void;
        },
        'measureInWindow',
      )
      .mockImplementation(function (this: { props?: Record<string, unknown> }, callback) {
        const label = this.props?.accessibilityLabel;
        const at = label === 'Text color' ? COLOR_KEY : label === 'Presets' ? PRESETS_KEY : CONTENT;
        callback(at.x, at.y, at.width, at.height);
      });
    windowOf(375, 812);
  });

  afterEach(async () => {
    await act(async () => windowOf(750, 1334));
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  /** Lets the overlays' motion run to its end on Jest's clock. */
  const finishMotion = () => act(() => jest.advanceTimersByTimeAsync(600));

  it('pressing Bold on the toolbar runs toggleMark in the content', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load();

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Bold' }));

    expect(mockContent.runs).toEqual([['toggleMark', { name: 'bold' }]]);
  });

  it('a host placing the toolbar in its header still opens the panels', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(
      <EditorScreen>
        <DocumentEditor>
          <View testID="header">
            <Text>Notes</Text>
            <DocumentEditorToolbar />
          </View>
          <DocumentEditorContent />
        </DocumentEditor>
      </EditorScreen>,
    );
    await load();

    await user.press(within(screen.getByTestId('header')).getByRole('button', { name: 'Text color' }));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Text color', ...FADING_IN })).toBeOnTheScreen();
  });

  it('opens the panel the content requests and dismisses the request on close', async () => {
    const pressBack = catchBackPress();
    await render(<EditorScreen />);
    await load();

    await act(async () => mockContent.props?.onRequest(LINK_REQUEST));
    await finishMotion();
    const title = screen.getByRole('heading', { name: 'Link', ...FADING_IN });
    expect(dialogAround(title)).toHaveProp('aria-labelledby', title.props.nativeID);

    await pressBack();
    await finishMotion();

    expect(screen.queryByRole('heading', { name: 'Link', ...FADING_IN })).toBeNull();
    expect(mockBridge.current?.request).toBeNull();
  });

  it("opens the panel the toolbar's key names", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load();

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Text color' }));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Text color', ...FADING_IN })).toBeOnTheScreen();
  });

  it("opens a toolbar key's panel on a tablet as a popover at the key", async () => {
    windowOf(1024, 768);
    measureAt(COLOR_KEY);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load();

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Text color' }));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Text color', ...FADING_IN })).toBeOnTheScreen();
    // A popover leaves the screen behind it to screen readers, where a sheet hides it.
    expect(screen.getByTestId('app-screen', FADING_IN)).toHaveProp('aria-hidden', false);
    expect(viewsOver(COLOR_KEY)).toHaveLength(1);
  });

  it("hangs a tablet's panel from the docked key when the key pressed left before it was measured", async () => {
    windowOf(1024, 768);
    const docked: ContentRect = { x: 344, y: 730, width: 32, height: 32 };
    measureAt(docked);
    // Each measure answers only when the spec says, as a device answers a frame later; by then the key pressed may
    // be gone, and a view gone from the window measures as an empty box at its origin.
    const asked: { view: object; answer(...args: number[]): void }[] = [];
    jest
      .spyOn(
        View.prototype as unknown as { measureInWindow(callback: (...args: number[]) => void): void },
        'measureInWindow',
      )
      .mockImplementation(function (this: object, answer) {
        asked.push({ view: this, answer });
      });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load({ ...SNAPSHOT, focused: false });

    await user.press(within(screen.getByTestId('editor')).getByRole('button', { name: 'Text color' }));
    const pressed = asked.at(-1)?.view;
    // The content's snapshot of the focus the press arrived after moves the toolbar onto the keyboard's dock.
    await act(async () => mockContent.props?.onSnapshot({ ...SNAPSHOT, revision: 2 }));
    while (asked.length > 0) {
      const { view, answer } = asked.shift()!;
      const at = view === pressed ? { x: 0, y: 0, width: 0, height: 0 } : docked;
      await act(async () => answer(at.x, at.y, at.width, at.height));
    }
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Text color', ...FADING_IN })).toBeOnTheScreen();
    expect(viewsOver(docked)).toHaveLength(1);
  });

  it('closes the link panel on Apply and gives the content its focus back', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load();

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Link' }));
    await finishMotion();
    await user.type(screen.getByPlaceholderText('https://example.com', FADING_IN), 'https://example.test');
    await user.press(screen.getByRole('button', { name: 'Apply', ...FADING_IN }));
    await finishMotion();

    expect(mockContent.runs).toEqual([
      ['setLink', { href: 'https://example.test' }],
      ['focus', null],
    ]);
    expect(screen.queryByRole('heading', { name: 'Link', ...FADING_IN })).toBeNull();
  });
  /** Opens the slash menu as the content asks for it after a typed `/`, and lets its rows load and draw. */
  async function openSlashMenu(editor?: React.ReactNode, snapshot = SLASH_SNAPSHOT): Promise<void> {
    await render(<EditorScreen>{editor}</EditorScreen>);
    await load(snapshot);
    await act(async () => mockContent.props?.onRequest(SLASH_REQUEST));
    await finishMotion();
  }

  it('lists the items the content sends, in its order', async () => {
    await openSlashMenu();

    const title = screen.getByRole('heading', { name: 'Type to search', ...FADING_IN });
    const panel = dialogAround(title);
    if (panel === null) throw new Error('The slash menu is drawn in no dialog');
    expect(
      within(panel)
        .getAllByRole('button', FADING_IN)
        .map((row) => row.props.accessibilityLabel),
    ).toEqual(['Heading 1', 'Quote', 'Table']);
    expect(within(panel).getByText('Advanced', FADING_IN)).toBeOnTheScreen();
  });

  it("runs insertSlashItem with the pressed item's id", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSlashMenu();

    await user.press(screen.getByRole('button', { name: 'Quote', ...FADING_IN }));

    expect(mockContent.runs.filter(([name]) => name !== 'setSlashQuery')).toEqual([
      ['insertSlashItem', { id: 'blockquote' }],
      ['dismissRequest', { type: 'slash' }],
    ]);
  });

  it('closes when the content sends slash-closed', async () => {
    await openSlashMenu();
    expect(screen.getByRole('button', { name: 'Quote', ...FADING_IN })).toBeOnTheScreen();

    await act(async () => mockContent.props?.onRequest({ type: 'slash-closed' }));
    await finishMotion();

    expect(screen.queryByRole('button', { name: 'Quote', ...FADING_IN })).toBeNull();
  });
  it('a host that places DocumentEditorSlashMenu still gets the slash menu on a slash request', async () => {
    await openSlashMenu(
      <DocumentEditor>
        <View testID="header">
          <DocumentEditorToolbar />
        </View>
        <DocumentEditorContent />
        <DocumentEditorSlashMenu />
      </DocumentEditor>,
    );

    expect(screen.getByRole('button', { name: 'Quote', ...FADING_IN })).toBeOnTheScreen();
  });

  it('says no block matches while the content offers none', async () => {
    await openSlashMenu(undefined, SNAPSHOT);

    expect(screen.getByText('No matching blocks', FADING_IN)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Quote', ...FADING_IN })).toBeNull();
  });

  /** Opens the block menu as the content asks for it after a tap of the grip, and lets its rows draw. */
  async function openBlockMenu(editor?: React.ReactNode): Promise<void> {
    await render(<EditorScreen>{editor}</EditorScreen>);
    await load(BLOCK_MENU_SNAPSHOT);
    await act(async () => mockContent.props?.onRequest(BLOCK_MENU_REQUEST));
    await finishMotion();
  }

  it("lists the block's actions and runs the pressed one with its args", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openBlockMenu();
    const title = screen.getByRole('heading', { name: 'Block actions', ...FADING_IN });
    const panel = dialogAround(title);
    if (panel === null) throw new Error('The block menu is drawn in no dialog');
    expect(
      within(panel)
        .getAllByRole('button', FADING_IN)
        .map((row) => row.props.accessibilityLabel),
    ).toEqual(['Duplicate', 'Move up', 'Move down', 'Delete']);
    expect(within(panel).getByRole('radio', { name: 'Text', checked: true, ...FADING_IN })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Move down', ...FADING_IN }));
    await finishMotion();

    expect(mockContent.runs).toEqual([
      ['runBlockMenuItem', { id: 'move-down' }],
      ['dismissRequest', { type: 'block-menu' }],
      ['focus', null],
    ]);
    expect(screen.queryByRole('heading', { name: 'Block actions', ...FADING_IN })).toBeNull();
  });

  it('disables Move up on the first block', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openBlockMenu();
    const moveUp = screen.getByRole('button', { name: 'Move up', ...FADING_IN });

    expect(moveUp).toBeDisabled();
    await user.press(moveUp);

    expect(mockContent.runs).toEqual([]);
  });

  it('a host that places DocumentEditorBlockMenu still gets the block menu on a tap of the grip', async () => {
    await openBlockMenu(
      <DocumentEditor>
        <DocumentEditorContent />
        <DocumentEditorBlockMenu />
      </DocumentEditor>,
    );

    expect(screen.getByRole('button', { name: 'Move down', ...FADING_IN })).toBeOnTheScreen();
  });

  it('the caret entering a block it lays out opens no dialog, and offers Block settings', async () => {
    await render(<EditorScreen />);
    await load(TABLE_SNAPSHOT);
    await finishMotion();

    expect(screen.queryByRole('heading', { name: 'Block settings', ...FADING_IN })).toBeNull();
    expect(within(screen.getByTestId('screen')).getByRole('button', { name: 'Block settings' })).toBeOnTheScreen();
  });

  it('opens the layout panel from Block settings at the block the snapshot names', async () => {
    windowOf(1024, 768);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load(TABLE_SNAPSHOT);

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Block settings' }));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Block settings', ...FADING_IN })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Reset column widths', ...FADING_IN })).toBeOnTheScreen();
    // The popover hangs from the table, offset by where the content sits in the window.
    expect(viewsOver({ x: 16, y: 280, width: 343, height: 80 })).toHaveLength(1);
    expect(mockContent.runs).toEqual([['setLayoutPanel', { open: true }]]);
  });

  it("opens the section's controls from Block settings after a slash menu came and went", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load(SECTION_SNAPSHOT);
    await act(async () => mockContent.props?.onRequest(SLASH_REQUEST));
    await act(async () => mockContent.props?.onRequest({ type: 'slash-closed' }));
    await finishMotion();

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Block settings' }));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Block settings', ...FADING_IN })).toBeOnTheScreen();
    expect(screen.getByLabelText('Padding', FADING_IN)).toBeOnTheScreen();
  });

  it('closes the layout panel as the selection leaves every block it lays out', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load(TABLE_SNAPSHOT);
    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Block settings' }));
    await finishMotion();

    await act(async () => mockContent.props?.onSnapshot({ ...SNAPSHOT, revision: 2, layout: null }));
    await finishMotion();

    expect(screen.queryByRole('heading', { name: 'Block settings', ...FADING_IN })).toBeNull();
    // The panel stays closed as the selection comes back into the block.
    await act(async () => mockContent.props?.onSnapshot({ ...TABLE_SNAPSHOT, revision: 3 }));
    await finishMotion();
    expect(screen.queryByRole('heading', { name: 'Block settings', ...FADING_IN })).toBeNull();
  });

  it('opens as a popover on a portrait tablet and beside the content on a landscape tablet', async () => {
    windowOf(768, 1024);
    measureAt(PRESETS_KEY);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load(PRESETS_SNAPSHOT);

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Presets' }));
    await finishMotion();
    expect(screen.getByRole('heading', { name: 'Presets', ...FADING_IN })).toBeOnTheScreen();
    expect(screen.getByTestId('app-screen', FADING_IN)).toHaveProp('aria-hidden', false);
    expect(viewsOver(PRESETS_KEY)).toHaveLength(1);

    await act(async () => windowOf(1024, 768));
    await finishMotion();

    const beside = within(screen.getByTestId('editor')).getByRole('heading', { name: 'Presets' });
    expect(dialogAround(beside)).toBeNull();
    // The popover at the key has closed: the one heading left is the panel's beside the content.
    expect(screen.getAllByRole('heading', { name: 'Presets' })).toEqual([beside]);
    expect(within(screen.getByTestId('editor')).getByRole('button', { name: 'FAQ' })).toBeOnTheScreen();
  });

  it("the presets panel speaks the host's words", async () => {
    windowOf(768, 1024);
    measureAt(PRESETS_KEY);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(
      <EditorScreen>
        <DocumentEditor presetsPanelMessages={{ notAtCaret: 'Ne va pas au curseur' }} />
      </EditorScreen>,
    );
    await load({ ...PRESETS_SNAPSHOT, presets: [{ ...PRESETS_SNAPSHOT.presets[0], can: false }] });

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Presets' }));
    await finishMotion();

    expect(screen.getByHintText('Ne va pas au curseur', FADING_IN)).toBeOnTheScreen();
  });

  it('asks the content for the slash items only while the menu is open', async () => {
    await openSlashMenu();
    expect(mockContent.runs).toEqual([['setSlashQuery', { query: '' }]]);

    await act(async () => mockContent.props?.onRequest({ type: 'slash-closed' }));
    await finishMotion();

    expect(mockContent.runs).toEqual([
      ['setSlashQuery', { query: '' }],
      ['setSlashQuery', { query: null }],
    ]);
  });

  it("aborts the host's uploads when the content reloads, and when the editor unmounts", async () => {
    const signals: AbortSignal[] = [];
    const upload = (_file: unknown, { signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      return new Promise<{ url: string }>(() => undefined);
    };
    const view = await render(<DocumentEditor upload={upload} />);
    await load();
    const photo = { uri: 'file:///photos/cat.jpg', name: 'cat.jpg', mimeType: 'image/jpeg', size: 2048 };
    // As the upload panel holds a photo its picker handed the content.
    const handPhoto = () => mockBridge.current?.handedFiles.add(photo.uri);

    handPhoto();
    await act(async () => mockContent.props?.onUploadBegin?.(1, photo));
    expect(signals.map((signal) => signal.aborted)).toEqual([false]);
    // A reloaded content numbers its uploads from 1 again.
    await act(async () => mockContent.props?.onContentReady());
    expect(signals.map((signal) => signal.aborted)).toEqual([true]);

    handPhoto();
    await act(async () => mockContent.props?.onUploadBegin?.(1, photo));
    await view.unmount();
    expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
  });

  it('refuses a malformed upload from the content', async () => {
    const upload = jest.fn(() => new Promise<{ url: string }>(() => undefined));
    await render(<DocumentEditor upload={upload} />);
    await load();

    for (const file of [{ uri: 'file:///a.jpg', name: 'a.jpg', mimeType: 'image/jpeg' }, { uri: 3 }, null]) {
      await act(async () => mockContent.props?.onUploadBegin?.(1, file as never));
    }
    await act(async () =>
      mockContent.props?.onUploadBegin?.(1.5, { uri: 'file:///a.jpg', name: 'a.jpg', mimeType: 'image/jpeg', size: 1 }),
    );

    expect(upload).not.toHaveBeenCalled();
  });
});
