import { PortalHost } from '@rn-primitives/portal';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { smsProfile, type VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { profileMessagesOfHost } from '@/components/editor/web/editor/native/host-words';
import type { ChromeRequest, ContentRect } from '@/components/editor/web/editor/native/protocol';
import type { EditorContentHandle, EditorContentProps } from '../../lib/editor-bridge';
import { EMPTY_SNAPSHOT_FIELDS } from '../../lib/editor-bridge.testing';
import { AppScreen, windowOf } from '../../ui/overlay.testing';
import { SmsEditor, type SmsEditorProps } from './sms-editor';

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

/** The profile's variables. */
const DECLARATIONS: VariableDeclaration[] = [
  { name: 'first_name', label: 'First name', type: 'string' },
  { name: 'code', label: 'Code', type: 'string' },
];

/** The content's report of a focused body reading `body`, as revision `revision`. */
const snapshotOf = (body: string, revision = 1, fields: Partial<ContentSnapshot> = {}): ContentSnapshot => ({
  revision,
  doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: body }] }] },
  deltas: [],
  selection: { from: 1, to: 1, empty: true },
  focused: true,
  active: {},
  can: {},
  toolbarItems: [],
  link: { href: null },
  ...EMPTY_SNAPSHOT_FIELDS,
  body,
  ...fields,
});

/** Where a device lays the content out in the window. */
const CONTENT: ContentRect = { x: 16, y: 220, width: 343, height: 120 };

/** What the content asks for as the author types `{{` after the body's first word. */
const VARIABLE_REQUEST: ChromeRequest = { type: 'variable', query: '', rect: { x: 60, y: 10, width: 1, height: 18 } };

/** Where the view that places `node` in the window puts it, as a panel hung from a key is placed. */
function hungAt(node: ReturnType<typeof screen.getByRole>): { left: unknown; top: unknown } | null {
  for (let around: typeof node | null = node; around !== null; around = around.parent) {
    const style = StyleSheet.flatten(around.props.style) ?? {};
    if (style.left !== undefined && style.top !== undefined) return { left: style.left, top: style.top };
  }
  return null;
}

/** Readies the fake content, registers its handle and sends `snapshot`. */
async function load(snapshot: ContentSnapshot): Promise<void> {
  const content = mockContent.props;
  if (content === null) throw new Error('The content is not drawn');
  await act(async () => content.onContentReady());
  await act(async () => mockContent.register());
  await act(async () => mockContent.props?.onSnapshot(snapshot));
}

/** An app's screen: the editor given `props`, then the PortalHost its docked toolbar and panels draw in. */
function screenOf(props: Partial<SmsEditorProps>): React.JSX.Element {
  return (
    <>
      <AppScreen />
      <SmsEditor profile={smsProfile({ variables: DECLARATIONS })} value="Hi" label="Message" {...props} />
      <View testID="screen">
        <PortalHost />
      </View>
    </>
  );
}

/** Draws the screen, and answers how the host draws it again with other props. */
async function renderEditor(
  props: Partial<SmsEditorProps> = {},
): Promise<(next: Partial<SmsEditorProps>) => Promise<void>> {
  const drawn = await render(screenOf(props));
  return (next) => drawn.rerender(screenOf(next));
}

describe('SmsEditor', () => {
  beforeEach(() => {
    mockContent.props = null;
    mockContent.runs = [];
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest
      .spyOn(
        View.prototype as unknown as { measureInWindow(callback: (...args: number[]) => void): void },
        'measureInWindow',
      )
      .mockImplementation((callback) => callback(CONTENT.x, CONTENT.y, CONTENT.width, CONTENT.height));
    windowOf(375, 812);
  });

  afterEach(async () => {
    await act(async () => windowOf(750, 1334));
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("hangs a tablet's variable menu from the docked key when the key pressed left before it was measured", async () => {
    windowOf(1024, 768);
    const docked: ContentRect = { x: 344, y: 730, width: 32, height: 32 };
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
    await renderEditor();
    await load(snapshotOf('Hi', 1, { focused: false, variables: DECLARATIONS }));

    await user.press(screen.getByRole('button', { name: 'Variable' }));
    const pressed = asked.at(-1)?.view;
    // The content's snapshot of the focus the press arrived after moves the toolbar onto the keyboard's dock.
    await act(async () => mockContent.props?.onSnapshot(snapshotOf('Hi', 2, { variables: DECLARATIONS })));
    while (asked.length > 0) {
      const { view, answer } = asked.shift()!;
      const at = view === pressed ? { x: 0, y: 0, width: 0, height: 0 } : docked;
      await act(async () => answer(at.x, at.y, at.width, at.height));
    }
    await act(() => jest.advanceTimersByTimeAsync(600));

    expect(hungAt(screen.getByRole('button', { name: 'First name', ...FADING_IN }))).toEqual({
      left: docked.x,
      top: docked.y + docked.height + 4,
    });
  });

  it('counts units and segments', async () => {
    await renderEditor({ profile: smsProfile({ variables: DECLARATIONS, maxSegments: 2 }), value: 'a'.repeat(160) });
    expect(screen.getByText('160 / 160 GSM-7 - 1 of 2 segments')).toBeOnTheScreen();

    await load(snapshotOf('a'.repeat(161)));
    expect(screen.getByText('161 / 160 GSM-7 - 2 of 2 segments')).toBeOnTheScreen();

    await act(async () => mockContent.props?.onSnapshot(snapshotOf('ж'.repeat(70), 2)));
    expect(screen.getByText('70 / 70 UCS-2 - 1 of 2 segments')).toBeOnTheScreen();
  });

  it('announces going over maxSegments', async () => {
    // React Native's jest setup makes announceForAccessibility one shared mock, so its calls carry over between tests.
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await renderEditor({ value: 'a'.repeat(160) });
    await load(snapshotOf('a'.repeat(160)));
    expect(announce).not.toHaveBeenCalled();

    await act(async () => mockContent.props?.onSnapshot(snapshotOf('a'.repeat(161), 2)));

    expect(screen.getByText('The message is longer than allowed')).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('The message is longer than allowed');
  });

  it('inserts the variable picked from the panel the content asked for', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderEditor();
    await load(snapshotOf('Hi', 1, { variables: DECLARATIONS }));

    await act(async () => mockContent.props?.onRequest(VARIABLE_REQUEST));
    await act(() => jest.advanceTimersByTimeAsync(600));
    await user.press(screen.getByRole('button', { name: 'Code', ...FADING_IN }));

    expect(mockContent.runs.filter(([name]) => name !== 'setVariablePanel')).toEqual([
      ['insertVariable', { name: 'code' }],
      ['dismissRequest', { type: 'variable' }],
    ]);
  });

  it("reports each edit's body to onChange, and not a value the host loads", async () => {
    const onChange = jest.fn();
    const redraw = await renderEditor({ onChange });
    await load(snapshotOf('Hi'));

    await act(async () => mockContent.props?.onSnapshot(snapshotOf('Hi there', 2)));
    await redraw({ value: 'Bye', onChange });
    await act(async () => mockContent.props?.onSnapshot(snapshotOf('Bye', 3)));
    await act(async () => mockContent.props?.onSnapshot(snapshotOf('Bye now', 4)));

    expect(onChange.mock.calls).toEqual([['Hi there'], ['Bye now']]);
  });

  it("hands the content a host's echo of a typed body as that body's revision, so typing ahead is kept", async () => {
    const redraw = await renderEditor();
    await load(snapshotOf('Hi'));
    await act(async () => mockContent.props?.onSnapshot(snapshotOf('Hi t', 2)));
    await act(async () => mockContent.props?.onSnapshot(snapshotOf('Hi th', 3)));

    await redraw({ value: 'Hi t' });

    expect(mockContent.props).toMatchObject({ value: 'Hi t', echoOf: 2 });
  });

  it("the content draws its own problems and empty variables in the host's words", async () => {
    await renderEditor({
      messages: {
        problem: (problem) => `Problème ${problem.kind}`,
        problemMarker: 'Problème ici',
        noVariables: 'Aucune variable',
      },
    });

    // The words cross the WebView as JSON, and the content reads them back.
    const crossed = JSON.parse(JSON.stringify(mockContent.props?.config.messages ?? null));
    const content = profileMessagesOfHost(crossed);

    expect(content.problem({ kind: 'sms-placeholder-malformed', block: null })).toBe(
      'Problème sms-placeholder-malformed',
    );
    expect(content.problemMarker).toBe('Problème ici');
    expect(content.noVariables).toBe('Aucune variable');
  });

  it('opens no menu the content asks for while read-only', async () => {
    await renderEditor({ readOnly: true });
    await load(snapshotOf('Hi', 1, { variables: DECLARATIONS }));

    await act(async () => mockContent.props?.onRequest(VARIABLE_REQUEST));
    await act(() => jest.advanceTimersByTimeAsync(600));

    expect(screen.queryByRole('button', { name: 'Code', ...FADING_IN })).toBeNull();
  });
});
