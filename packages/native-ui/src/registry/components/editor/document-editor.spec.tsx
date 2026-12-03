import { PortalHost } from '@rn-primitives/portal';
import { act, configure, render, screen, userEvent, within } from '@testing-library/react-native';
import { AccessibilityInfo, View } from 'react-native';
import type { ContentSnapshot, MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { ChromeRequest } from '@/components/editor/web/editor/native/protocol';
import type { EditorContentHandle, EditorContentProps } from '../../lib/editor-bridge';
import { catchBackPress, windowOf } from '../../ui/overlay.testing';
import { Text } from '../../ui/text';
import { DocumentEditor, DocumentEditorContent, DocumentEditorToolbar } from './document-editor';

// Jest runs no Reanimated frame into the props a query reads, so the opacity an overlay's fade starts at hides it.
configure({ defaultIncludeHiddenElements: true });

/** What the fake content was last given, and the commands it ran. */
const mockContent: { props: EditorContentProps | null; runs: unknown[][]; register(): void } = {
  props: null,
  runs: [],
  register: () => undefined,
};

// Jest draws a DOM component as a WebView with no page in it; the fake stands where the content's page would.
jest.mock('./editor-content', () => {
  const { useImperativeHandle, useState } = jest.requireActual<typeof import('react')>('react');
  function FakeEditorContent(props: EditorContentProps): null {
    const [registered, setRegistered] = useState(false);
    mockContent.props = props;
    mockContent.register = () => setRegistered(true);
    useImperativeHandle(
      props.ref,
      () => (registered ? { run: (...args) => void mockContent.runs.push(args) } : ({} as EditorContentHandle)),
      [registered],
    );
    return null;
  }
  return { __esModule: true, default: FakeEditorContent };
});

const item = (id: string, label: string, state: Partial<MenuItemSnapshot> = {}): MenuItemSnapshot => ({
  id,
  label,
  keywords: [],
  can: true,
  ...state,
});

/** A focused empty paragraph, whose toolbar holds Bold and the colour key. */
const SNAPSHOT: ContentSnapshot = {
  revision: 1,
  doc: { type: 'doc', content: [{ type: 'paragraph' }] },
  deltas: [],
  selection: { from: 1, to: 1, empty: true },
  focused: true,
  active: {},
  can: {},
  toolbarItems: [item('bold', 'Bold', { active: false }), item('color', 'Text color')],
  link: { href: null },
};

/** What the content asks for as the author opens Link on a word near the top of the document. */
const LINK_REQUEST: ChromeRequest = {
  type: 'link',
  href: null,
  target: 'text',
  problems: null,
  rect: { x: 12, y: 40, width: 30, height: 18 },
};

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
      {children ?? <DocumentEditor testID="editor" />}
      <View testID="screen">
        <PortalHost />
      </View>
    </>
  );
}

describe('DocumentEditor', () => {
  beforeEach(() => {
    mockContent.props = null;
    mockContent.runs = [];
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    // Jest lays nothing out; a device reports the content 220pt down the window.
    jest
      .spyOn(
        View.prototype as unknown as { measureInWindow(callback: (...args: number[]) => void): void },
        'measureInWindow',
      )
      .mockImplementation((callback) => callback(16, 220, 343, 400));
    windowOf(375, 812);
  });

  afterEach(() => {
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

    expect(screen.getByRole('heading', { name: 'Text color' })).toBeOnTheScreen();
  });

  it('opens the panel the content requests and dismisses the request on close', async () => {
    const pressBack = catchBackPress();
    await render(<EditorScreen />);
    await load();

    await act(async () => mockContent.props?.onRequest(LINK_REQUEST));
    await finishMotion();
    expect(screen.getByRole('heading', { name: 'Link' })).toBeOnTheScreen();

    await pressBack();
    await finishMotion();

    // The panel the request opened stays open until the request is dismissed.
    expect(screen.queryByRole('heading', { name: 'Link' })).toBeNull();
  });

  it("opens the panel the toolbar's key names", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<EditorScreen />);
    await load();

    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Text color' }));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Text color' })).toBeOnTheScreen();
    expect(screen.getAllByRole('radio', { name: 'None' })).toHaveLength(2);
  });
});
