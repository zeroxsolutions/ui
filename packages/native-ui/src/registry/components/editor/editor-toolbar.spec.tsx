import { PortalHost } from '@rn-primitives/portal';
import { act, render, screen, userEvent, within } from '@testing-library/react-native';
import { View } from 'react-native';
import type { JsonNode } from 'test-renderer';
import type { ContentSnapshot, MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import type { EditorContentHandle, EditorContentProps } from '../../lib/editor-bridge';
import { EMPTY_SNAPSHOT_FIELDS } from '../../lib/editor-bridge.testing';
import { Text } from '../../ui/text';
import { DocumentEditor, DocumentEditorContent, DocumentEditorToolbar } from './document-editor';
import { EditorToolbar, EditorToolbarItem } from './editor-toolbar';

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

beforeEach(() => {
  mockContent.props = null;
  mockContent.runs = [];
});

const item = (id: string, label: string, state: Partial<MenuItemSnapshot> = {}): MenuItemSnapshot => ({
  id,
  label,
  keywords: [],
  can: true,
  ...state,
});

/** A snapshot whose toolbar is `toolbarItems`, with Bold, Undo and the slash key unless given others. */
function snapshotWith(
  toolbarItems: MenuItemSnapshot[] = [
    item('bold', 'Bold', { active: false }),
    item('undo', 'Undo'),
    item('slash', 'Insert'),
  ],
): ContentSnapshot {
  return {
    revision: 1,
    doc: { type: 'doc', content: [{ type: 'paragraph' }] },
    deltas: [],
    selection: { from: 1, to: 1, empty: true },
    focused: true,
    active: {},
    can: {},
    toolbarItems,
    link: { href: null },
    ...EMPTY_SNAPSHOT_FIELDS,
  };
}

/** The roles of the drawn tree, in document order. */
function rolesIn(node: JsonNode | null): string[] {
  if (node === null || typeof node === 'string') return [];
  const own = typeof node.props.role === 'string' ? [node.props.role] : [];
  return [...own, ...node.children.flatMap(rolesIn)];
}

/** Readies the fake content, registers its handle and sends `snapshot`. */
async function load(snapshot: ContentSnapshot = snapshotWith()): Promise<void> {
  const content = mockContent.props;
  if (content === null) throw new Error('The content is not drawn');
  await act(async () => content.onContentReady());
  await act(async () => mockContent.register());
  await act(async () => mockContent.props?.onSnapshot(snapshot));
}

/** A host that places the toolbar itself, with `onOpen`. */
function placed(onOpen = jest.fn()): React.JSX.Element {
  return (
    <DocumentEditor>
      <DocumentEditorToolbar onOpen={onOpen} />
      <DocumentEditorContent />
    </DocumentEditor>
  );
}

describe('DocumentEditorToolbar', () => {
  it('presses Bold to run toggleMark', async () => {
    const user = userEvent.setup();
    await render(placed());
    await load();

    await user.press(screen.getByRole('button', { name: 'Bold' }));

    expect(mockContent.runs).toEqual([['toggleMark', { name: 'bold' }]]);
  });

  it('shows a mark active at the caret as pressed', async () => {
    await render(placed());
    await load(snapshotWith([item('bold', 'Bold', { active: true }), item('italic', 'Italic', { active: false })]));

    expect(screen.getByRole('button', { name: 'Bold' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Italic' })).not.toBeSelected();
  });

  it('disables a command the caret cannot take', async () => {
    const user = userEvent.setup();
    await render(placed());
    await load(snapshotWith([item('undo', 'Undo', { can: false }), item('redo', 'Redo')]));

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(mockContent.runs).toEqual([['redo', null]]);
  });

  it('opens the slash menu from its key', async () => {
    const user = userEvent.setup();
    const onOpen = jest.fn();
    await render(placed(onOpen));
    await load();

    await user.press(screen.getByRole('button', { name: 'Insert' }));

    expect(onOpen.mock.calls).toEqual([['slash']]);
    expect(mockContent.runs).toEqual([]);
  });

  it("names every control in the host's words", async () => {
    const user = userEvent.setup();
    await render(placed());
    await load(snapshotWith([item('bold', 'Gras', { active: false }), item('undo', 'Annuler')]));

    await user.press(screen.getByRole('button', { name: 'Gras' }));

    expect(screen.getByRole('button', { name: 'Annuler' })).toBeOnTheScreen();
    expect(mockContent.runs).toEqual([['toggleMark', { name: 'bold' }]]);
  });

  it('draws nothing before the content sends its first snapshot', async () => {
    await render(placed());

    expect(screen.queryByRole('button', { name: 'Bold' })).toBeNull();
  });

  it('a host places the toolbar in its header', async () => {
    const user = userEvent.setup();
    await render(
      <DocumentEditor>
        <View testID="header">
          <Text>Notes</Text>
          <DocumentEditorToolbar />
        </View>
        <DocumentEditorContent />
      </DocumentEditor>,
    );
    await load();

    // Testing Library finds by role only a leaf, so the toolbar is counted by its Bold.
    expect(screen.getAllByRole('button', { name: 'Bold' })).toHaveLength(1);
    await user.press(within(screen.getByTestId('header')).getByRole('button', { name: 'Bold' }));

    expect(mockContent.runs).toEqual([['toggleMark', { name: 'bold' }]]);
  });

  it('rules off a group only between two controls it draws', async () => {
    await render(placed());
    await load(
      snapshotWith([
        item('not-native', 'Not native'),
        item('bold', 'Bold', { separatorBefore: true, active: false }),
        item('also-not-native', 'Also not native', { separatorBefore: true }),
        item('undo', 'Undo'),
        item('trailing', 'Trailing', { separatorBefore: true }),
      ]),
    );
    // Testing Library finds by role only an accessibility element, which a rule is not, so the tree is read.
    expect(rolesIn(screen.toJSON())).toEqual(['group', 'button', 'separator', 'button']);
    expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual(['Bold', 'Undo']);
  });

  it('is drawn under the content, inside the editor, while the content has no focus', async () => {
    const user = userEvent.setup();
    await render(
      <>
        <DocumentEditor testID="editor" />
        <View testID="screen">
          <PortalHost />
        </View>
      </>,
    );
    await load({ ...snapshotWith(), focused: false });

    expect(within(screen.getByTestId('screen')).queryByRole('button', { name: 'Bold' })).toBeNull();
    await user.press(within(screen.getByTestId('editor')).getByRole('button', { name: 'Bold' }));

    expect(mockContent.runs).toEqual([['toggleMark', { name: 'bold' }]]);
  });

  it("rides in the screen's PortalHost, out of the editor, while the content has focus", async () => {
    const user = userEvent.setup();
    await render(
      <>
        <DocumentEditor testID="editor" />
        <View testID="screen">
          <PortalHost />
        </View>
      </>,
    );
    await load({ ...snapshotWith(), focused: true });

    expect(within(screen.getByTestId('editor')).queryByRole('button', { name: 'Bold' })).toBeNull();
    await user.press(within(screen.getByTestId('screen')).getByRole('button', { name: 'Bold' }));
    expect(mockContent.runs).toEqual([['toggleMark', { name: 'bold' }]]);

    await act(async () => mockContent.props?.onSnapshot({ ...snapshotWith(), revision: 2, focused: false }));

    expect(within(screen.getByTestId('screen')).queryByRole('button', { name: 'Bold' })).toBeNull();
    expect(within(screen.getByTestId('editor')).getAllByRole('button', { name: 'Bold' })).toHaveLength(1);
  });
});

describe('EditorToolbar', () => {
  it('is a group named by its label', async () => {
    await render(
      <EditorToolbar testID="toolbar" label="Text tools">
        <Text>Tools</Text>
      </EditorToolbar>,
    );

    // Testing Library finds by role only a leaf, so the role and name are read off the view.
    const toolbar = screen.getByTestId('toolbar');
    expect(toolbar.props).toMatchObject({ role: 'group', 'aria-label': 'Text tools' });
    expect(toolbar).toHaveTextContent('Tools');
  });

  it('disables every item while the toolbar is disabled', async () => {
    await render(
      <EditorToolbar label="Formatting" disabled>
        <EditorToolbarItem item={item('bold', 'Bold')} onPress={() => undefined} />
      </EditorToolbar>,
    );

    expect(screen.getByRole('button', { name: 'Bold' })).toBeDisabled();
  });

  it('says where an item belongs when drawn outside it', async () => {
    // React logs the error it rethrows; the spec reads the throw.
    const logged = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    try {
      await expect(render(<EditorToolbarItem item={item('bold', 'Bold')} onPress={() => undefined} />)).rejects.toThrow(
        'EditorToolbarItem must be inside EditorToolbar',
      );
    } finally {
      logged.mockRestore();
    }
  });
});
