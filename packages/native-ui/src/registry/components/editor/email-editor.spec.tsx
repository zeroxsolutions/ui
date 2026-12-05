import { PortalHost } from '@rn-primitives/portal';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import {
  emailPreset,
  emailProfile,
  type EditorEmailBlock,
  type ProfileProblem,
  type VariableDeclaration,
} from '@zeroxsolutions/editor-core/profiles/index';
import type { RenderedEmail } from '@zeroxsolutions/editor-core/template/email/index';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { profileMessagesOfHost } from '@/components/editor/web/editor/native/host-words';
import type { ChromeRequest, ContentRect } from '@/components/editor/web/editor/native/protocol';
import { DEFAULT_IMAGE_WORDS } from '@/components/editor/web/editor/document/features/image/image-words';
import type { EditorContentHandle, EditorContentProps } from '../../lib/editor-bridge';
import { EMPTY_SNAPSHOT_FIELDS } from '../../lib/editor-bridge.testing';
import { AppScreen, windowOf } from '../../ui/overlay.testing';
import { EmailEditor, type EmailEditorProps, type EmailEditorRenderer } from './email-editor';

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

// The preview's frame is a DOM component too, whose page jest does not draw.
jest.mock('./email-preview-frame', () => ({ __esModule: true, default: () => null }));

/** The profile's variables. */
const DECLARATIONS: VariableDeclaration[] = [
  { name: 'first_name', label: 'First name', type: 'string' },
  { name: 'order_url', label: 'Order link', type: 'url' },
];

/** An email of one line reading `text`. */
const emailOf = (text: string): EditorEmailBlock[] => [
  { id: 'p1', key: 'p1', type: 'paragraph', attributes: {}, content: { text } },
];

/** The content's report of a focused email holding `blocks`, as revision `revision`. */
const snapshotOf = (
  blocks: EditorEmailBlock[],
  revision = 1,
  fields: Partial<ContentSnapshot> = {},
): ContentSnapshot => ({
  revision,
  doc: { type: 'doc', content: [{ type: 'paragraph' }] },
  deltas: [],
  selection: { from: 1, to: 1, empty: true },
  focused: true,
  active: {},
  can: {},
  toolbarItems: [{ id: 'bold', label: 'Bold', keywords: [], can: true }],
  link: { href: null },
  ...EMPTY_SNAPSHOT_FIELDS,
  blocks,
  ...fields,
});

/** A renderer that answers one email, which the preview draws. */
const RENDERER: EmailEditorRenderer = {
  render: (): RenderedEmail => ({
    subject: 'Your order has shipped',
    preheader: '',
    html: '<p>Shipped</p>',
    text: 'Shipped',
    problems: [],
  }),
};

/** The logo the preview's layout draws. */
const LOGO = { url: 'https://cdn.example.test/logo.png', alt: 'Logo', width: 120 };

/** Where a device lays the content out in the window. */
const CONTENT: ContentRect = { x: 16, y: 220, width: 343, height: 120 };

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

/** Sends the content's `request`, and lets the panel it opens measure the content and draw. */
async function ask(request: ChromeRequest): Promise<void> {
  await act(async () => mockContent.props?.onRequest(request));
  await act(() => jest.advanceTimersByTimeAsync(600));
}

/** An app's screen: the editor given `props`, then the PortalHost its docked toolbar and panels draw in. */
function screenOf(props: Partial<EmailEditorProps>): React.JSX.Element {
  return (
    <>
      <AppScreen />
      <EmailEditor
        profile={emailProfile({ variables: DECLARATIONS })}
        value={emailOf('Hi')}
        label="Email body"
        {...props}
      />
      <View testID="screen">
        <PortalHost />
      </View>
    </>
  );
}

/** Draws the screen, and answers how the host draws it again with other props. */
async function renderEditor(
  props: Partial<EmailEditorProps> = {},
): Promise<(next: Partial<EmailEditorProps>) => Promise<void>> {
  const drawn = await render(screenOf(props));
  return (next) => drawn.rerender(screenOf(next));
}

describe('EmailEditor', () => {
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
    await load(snapshotOf(emailOf('Hi'), 1, { focused: false, variables: DECLARATIONS }));

    await user.press(screen.getByRole('button', { name: 'Variable' }));
    const pressed = asked.at(-1)?.view;
    // The content's snapshot of the focus the press arrived after moves the toolbar onto the keyboard's dock.
    await act(async () => mockContent.props?.onSnapshot(snapshotOf(emailOf('Hi'), 2, { variables: DECLARATIONS })));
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

  it('reports each edit as email blocks', async () => {
    const onChange = jest.fn();
    const redraw = await renderEditor({ onChange });
    await load(snapshotOf(emailOf('Hi')));

    const edited = emailOf('Hi there');
    await act(async () => mockContent.props?.onSnapshot(snapshotOf(edited, 2)));
    await redraw({ value: emailOf('Bye'), onChange });
    await act(async () => mockContent.props?.onSnapshot(snapshotOf(emailOf('Bye'), 3)));
    await act(async () => mockContent.props?.onSnapshot(snapshotOf(emailOf('Bye now'), 4)));

    expect(onChange.mock.calls).toEqual([[edited], [emailOf('Bye now')]]);
    // The host hands back the very blocks it was given, which the content then leaves alone.
    expect(onChange.mock.calls[0][0]).toBe(edited);
  });

  it("reports the profile's problems to onValidate", async () => {
    const onValidate = jest.fn();
    await renderEditor({ onValidate });
    const missing: ProfileProblem = { kind: 'variable-undeclared', block: 'p1', name: 'plan' };
    await load(snapshotOf(emailOf('Hi')));

    await act(async () =>
      mockContent.props?.onSnapshot(snapshotOf(emailOf('Hi {{plan}}'), 2, { problems: [missing] })),
    );
    await act(async () =>
      mockContent.props?.onSnapshot(snapshotOf(emailOf('Hi {{plan}}!'), 3, { problems: [missing] })),
    );

    expect(onValidate.mock.calls).toEqual([[[]], [[missing]]]);
  });

  it("the content draws its own problems and the image block in the host's words", async () => {
    await renderEditor({
      messages: {
        problem: (problem) =>
          problem.name === undefined ? `Problème ${problem.kind}` : `Variable {{${problem.name}}} : ${problem.kind}`,
        imageInvalid: (secure) => (secure ? 'Image en https:// seulement' : 'Image en http(s)://'),
        imageBlock: { ...DEFAULT_IMAGE_WORDS, edit: 'Modifier' },
      },
    });

    // The words cross the WebView as JSON, and the content reads them back.
    const crossed = JSON.parse(JSON.stringify(mockContent.props?.config.messages));
    const content = profileMessagesOfHost(crossed);

    expect(content.problem({ kind: 'text-empty', block: 'p1' })).toBe('Problème text-empty');
    expect(content.problem({ kind: 'required-variable-not-printed', block: null, name: 'unsubscribe_url' })).toBe(
      'Variable {{unsubscribe_url}} : required-variable-not-printed',
    );
    expect(content.imageInvalid(true)).toBe('Image en https:// seulement');
    expect(content.imageBlock.edit).toBe('Modifier');
  });

  it("offers the host's presets in the toolbar and its panel", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const profile = emailProfile({ variables: DECLARATIONS });
    const signOff = emailPreset(profile, {
      id: 'sign-off',
      label: 'Sign-off',
      icon: () => null,
      blocks: [{ id: null, key: '', type: 'paragraph', attributes: {}, content: { text: 'Thanks' } }],
    });
    await renderEditor({ profile, presets: [signOff] });
    await load(
      snapshotOf(emailOf('Hi'), 1, {
        toolbarItems: [{ id: 'presets', label: 'Presets', keywords: [], can: true }],
      }),
    );

    expect(mockContent.props?.config.presets).toEqual([{ ...signOff, icon: null }]);
    await user.press(screen.getByRole('button', { name: 'Presets' }));
    await act(async () =>
      mockContent.props?.onSnapshot(
        snapshotOf(emailOf('Hi'), 2, {
          toolbarItems: [{ id: 'presets', label: 'Presets', keywords: [], can: true }],
          presets: [{ id: 'sign-off', label: 'Sign-off', description: '', keywords: [], can: true }],
        }),
      ),
    );
    await act(() => jest.advanceTimersByTimeAsync(600));
    await user.press(screen.getByRole('button', { name: 'Sign-off', ...FADING_IN }));

    expect(mockContent.runs).toContainEqual(['insertPreset', { id: 'sign-off', level: 'top' }]);
  });

  it("the presets panel says what it holds in the host's words", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const profile = emailProfile({ variables: DECLARATIONS });
    const signOff = emailPreset(profile, {
      id: 'sign-off',
      label: 'Sign-off',
      blocks: [{ id: null, key: '', type: 'paragraph', attributes: {}, content: { text: 'Thanks' } }],
    });
    await renderEditor({
      profile,
      presets: [signOff],
      presetsPanelMessages: { empty: 'Aucun modèle ici', notAtCaret: 'Ne va pas au curseur' },
    });
    const presetsKey = { toolbarItems: [{ id: 'presets', label: 'Presets', keywords: [], can: true }] };
    await load(snapshotOf(emailOf('Hi'), 1, presetsKey));

    await user.press(screen.getByRole('button', { name: 'Presets' }));
    await act(() => jest.advanceTimersByTimeAsync(600));

    expect(screen.getByText('Aucun modèle ici', FADING_IN)).toBeOnTheScreen();
    await act(async () =>
      mockContent.props?.onSnapshot(
        snapshotOf(emailOf('Hi'), 2, {
          ...presetsKey,
          presets: [{ id: 'sign-off', label: 'Sign-off', description: '', keywords: [], can: false }],
        }),
      ),
    );
    expect(screen.getByHintText('Ne va pas au curseur', FADING_IN)).toBeOnTheScreen();
  });

  it('read only shows no toolbar and no panel opens', async () => {
    await renderEditor({ readOnly: true });
    await load(snapshotOf(emailOf('Hi'), 1, { focused: false }));

    await ask({ type: 'slash', query: '', rect: { x: 20, y: 10, width: 1, height: 18 } });

    expect(screen.queryByRole('group', { name: 'Formatting', ...FADING_IN })).toBeNull();
    expect(screen.queryByRole('dialog', FADING_IN)).toBeNull();
    expect(screen.queryByRole('heading', FADING_IN)).toBeNull();
  });

  it("offers the email profile's variables when the content asks", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderEditor();
    await load(snapshotOf(emailOf('Hi'), 1, { variables: DECLARATIONS }));

    await ask({ type: 'variable', query: '', rect: { x: 60, y: 10, width: 1, height: 18 } });
    await user.press(screen.getByRole('button', { name: 'First name', ...FADING_IN }));

    expect(mockContent.runs.filter(([name]) => name !== 'setVariablePanel')).toEqual([
      ['insertVariable', { name: 'first_name' }],
      ['dismissRequest', { type: 'variable' }],
    ]);
  });

  it('shows the preview behind a tab on a phone and on a portrait tablet, and beside the editor on a landscape tablet', async () => {
    const tabsAt = async (width: number, height: number): Promise<number> => {
      await act(async () => windowOf(width, height));
      return screen.queryAllByRole('tab').length;
    };
    await renderEditor({
      renderer: RENDERER,
      previewInput: { subject: 'Shipped', preheader: null, locale: 'en', layoutProps: { logo: LOGO, footer: [] } },
    });
    await load(snapshotOf(emailOf('Hi')));

    expect(await tabsAt(375, 812)).toBe(2);
    expect(await tabsAt(768, 1024)).toBe(2);
    expect(await tabsAt(1024, 768)).toBe(0);
  });

  it("lists a renderer that throws as a problem in the host's words, and the editor stays up", async () => {
    await renderEditor({
      messages: { previewFailed: "L'aperçu n'a pas pu être rendu" },
      renderer: {
        render: () => {
          throw new Error('The layout needs a logo');
        },
      },
      previewInput: { subject: 'Shipped', preheader: null, locale: 'en', layoutProps: { logo: LOGO, footer: [] } },
    });
    await load(snapshotOf(emailOf('Hi')));

    await act(() => jest.advanceTimersByTimeAsync(600));

    expect(screen.getByText("L'aperçu n'a pas pu être rendu")).toBeOnTheScreen();
  });
});
