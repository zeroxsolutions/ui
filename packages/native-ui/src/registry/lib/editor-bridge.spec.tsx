import { act, render, screen, userEvent } from '@testing-library/react-native';
import { useState, type ReactNode } from 'react';
import type { Delta, DocJSON } from '@zeroxsolutions/editor-core/document/core/index';
import type { ContentSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { DocumentEditor } from '../components/editor/document-editor';
import EditorContent from '../components/editor/editor-content';
import { Button } from '../ui/button';
import { Text } from '../ui/text';
import {
  useEditorBridge,
  type ContentValue,
  type EditorBridge,
  type EditorContentHandle,
  type EditorContentProps,
} from './editor-bridge';
import { EMPTY_SNAPSHOT_FIELDS } from './editor-bridge.testing';

/** What the fake content was last given, the commands it ran, and how it registers its handle. */
const mockContent: { props: EditorContentProps | null; runs: unknown[][]; register(): void } = {
  props: null,
  runs: [],
  register: () => undefined,
};

// Jest draws a DOM component as a WebView with no page in it; the fake stands where the content's page would.
jest.mock('../components/editor/editor-content', () => {
  const { useImperativeHandle, useState: useFakeState } = jest.requireActual<typeof import('react')>('react');
  function FakeEditorContent(props: EditorContentProps): null {
    const [registered, setRegistered] = useFakeState(false);
    mockContent.props = props;
    mockContent.register = () => setRegistered(true);
    useImperativeHandle(
      props.ref,
      // Until the page registers its handle, the WebView's proxy answers no `run`.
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

function docOf(text: string): DocJSON {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

function snapshotOf(revision: number, doc: DocJSON, deltas: Delta[] = []): ContentSnapshot {
  return {
    revision,
    doc,
    deltas,
    selection: { from: 1, to: 1, empty: true },
    focused: true,
    active: {},
    can: {},
    toolbarItems: [],
    link: { href: null },
    ...EMPTY_SNAPSHOT_FIELDS,
  };
}

/** The props the content was last given. */
function content(): EditorContentProps {
  if (mockContent.props === null) throw new Error('The content is not drawn');
  return mockContent.props;
}

async function push(snapshot: ContentSnapshot): Promise<void> {
  await act(async () => content().onSnapshot(snapshot));
}

async function ready(): Promise<void> {
  await act(async () => content().onContentReady());
}

/** The text of a snapshot's document, as an SMS reports its body. */
const textOf = (snapshot: ContentSnapshot): ContentValue => snapshot.doc.content?.[0]?.content?.[0]?.text ?? '';

/**
 * A host that holds an email's or an SMS's value in state: Echo hands back what the last snapshot reported, Keep
 * remembers it and Restore hands the remembered one back, Open another and Copy hand over a new value.
 */
function Host({ snapshotValue }: { snapshotValue?(snapshot: ContentSnapshot): ContentValue }): ReactNode {
  const [value, setValue] = useState<ContentValue>();
  const [kept, setKept] = useState<ContentValue>();
  const bridge = useEditorBridge({ value, snapshotValue });
  const reported = (): ContentValue | undefined =>
    bridge.snapshot === null ? undefined : (snapshotValue ?? ((snapshot) => snapshot.doc))(bridge.snapshot);
  return (
    <>
      <EditorContent kind="email" config={{}} ref={bridge.contentRef} {...bridge.contentProps} />
      <Button onPress={() => setValue(reported())}>
        <Text>Echo</Text>
      </Button>
      <Button onPress={() => setKept(reported())}>
        <Text>Keep</Text>
      </Button>
      <Button onPress={() => setValue(kept)}>
        <Text>Restore</Text>
      </Button>
      <Button onPress={() => setValue(docOf('another'))}>
        <Text>Open another</Text>
      </Button>
      <Button onPress={() => setValue(structuredClone(reported()))}>
        <Text>Copy</Text>
      </Button>
      <Button onPress={() => bridge.run('toggleMark', { name: 'bold' })}>
        <Text>Bold</Text>
      </Button>
      <Button onPress={() => bridge.run('undo')}>
        <Text>Undo</Text>
      </Button>
      <Button onPress={() => bridge.dismissRequest()}>
        <Text>Dismiss</Text>
      </Button>
    </>
  );
}

describe('DocumentEditor', () => {
  it("hands a snapshot's deltas to onChange once per snapshot", async () => {
    const onChange = jest.fn();
    await render(<DocumentEditor onChange={onChange} />);
    await ready();
    const first: Delta = { version: 1, changes: ['o'] };
    const second: Delta = { version: 2, changes: ['n'] };

    await push(snapshotOf(1, docOf('on'), [first, second]));
    await push(snapshotOf(2, docOf('on')));

    expect(onChange.mock.calls).toEqual([[first], [second]]);
  });

  it('passes a change of editable to the content after it mounts', async () => {
    function Host(): ReactNode {
      const [editable, setEditable] = useState(true);
      return (
        <>
          <DocumentEditor editable={editable} />
          <Button onPress={() => setEditable(false)}>
            <Text>Lock</Text>
          </Button>
        </>
      );
    }
    const user = userEvent.setup();
    await render(<Host />);
    await ready();
    expect(content().config.editable).toBe(true);

    await user.press(screen.getByText('Lock'));

    expect(content().config.editable).toBe(false);
  });

  it('calls onReady once, on the first snapshot, with the document it reports', async () => {
    const seen: (DocJSON | null)[] = [];
    const initial = docOf('initial');
    await render(<DocumentEditor content={initial} onReady={(editor) => seen.push(editor.getJSON())} />);
    await ready();
    expect(seen).toEqual([]);

    await push(snapshotOf(1, initial));
    await push(snapshotOf(2, docOf('typed')));

    expect(seen).toEqual([initial]);
  });

  it('sends the last document again after the content reloads', async () => {
    const initial = docOf('initial');
    await render(<DocumentEditor content={initial} />);
    await ready();
    expect(content()).toMatchObject({ epoch: 1, value: initial, echoOf: null });
    const last = docOf('typed');

    await push(snapshotOf(1, docOf('typ')));
    await push(snapshotOf(2, last));
    await ready();

    expect(content()).toMatchObject({ epoch: 2, echoOf: null });
    expect(content().value).toBe(last);
  });
});

describe('useEditorBridge', () => {
  it('passes the revision of the snapshot whose document the host echoes', async () => {
    const user = userEvent.setup();
    await render(<Host />);
    await ready();

    await push(snapshotOf(1, docOf('o')));
    await user.press(screen.getByText('Echo'));
    expect(content().echoOf).toBe(1);
    await push(snapshotOf(2, docOf('on')));
    await user.press(screen.getByText('Echo'));

    expect(content().echoOf).toBe(2);
  });

  it("marks a host's new document as no echo", async () => {
    const user = userEvent.setup();
    await render(<Host />);
    await ready();
    await push(snapshotOf(1, docOf('one')));

    await user.press(screen.getByText('Open another'));
    expect(content()).toMatchObject({ value: docOf('another'), echoOf: null });
    await user.press(screen.getByText('Copy'));

    expect(content()).toMatchObject({ value: docOf('one'), echoOf: null });
  });

  it.each([
    ['an object', undefined, docOf('one')],
    ['a string', textOf, 'one'],
  ])(
    'applies an older document restored after a newer one was acknowledged, for %s',
    async (_kind, snapshotValue, older) => {
      const user = userEvent.setup();
      await render(<Host snapshotValue={snapshotValue} />);
      await ready();
      await push(snapshotOf(1, docOf('one')));
      await user.press(screen.getByText('Keep'));
      await push(snapshotOf(2, docOf('one two')));
      await user.press(screen.getByText('Echo'));
      expect(content().echoOf).toBe(2);

      await user.press(screen.getByText('Restore'));

      expect(content()).toMatchObject({ value: older, echoOf: null });
    },
  );

  it('sends what changed while the content was loading', async () => {
    const user = userEvent.setup();
    await render(<Host />);
    expect(content().epoch).toBe(0);

    await user.press(screen.getByText('Open another'));
    await ready();

    expect(content()).toMatchObject({ epoch: 1, value: docOf('another'), echoOf: null });
  });

  it('drops a command sent before the content is ready', async () => {
    const user = userEvent.setup();
    await render(<Host />);

    await user.press(screen.getByText('Bold'));
    await act(async () => mockContent.register());
    await user.press(screen.getByText('Bold'));
    await user.press(screen.getByText('Undo'));

    expect(mockContent.runs).toEqual([
      ['toggleMark', { name: 'bold' }],
      ['undo', null],
    ]);
  });

  it('tells the content which request the host closed', async () => {
    const user = userEvent.setup();
    await render(<Host />);
    await act(async () => mockContent.register());

    await user.press(screen.getByText('Dismiss'));
    expect(mockContent.runs).toEqual([]);

    await act(async () => content().onRequest({ type: 'slash-closed' }));
    await user.press(screen.getByText('Dismiss'));

    expect(mockContent.runs).toEqual([['dismissRequest', { type: 'slash-closed' }]]);
  });
  it('names the request that arrived in the same tick as the dismiss', async () => {
    const held: { bridge: EditorBridge | null } = { bridge: null };
    function Holder(): ReactNode {
      const bridge = useEditorBridge({});
      held.bridge = bridge;
      return <EditorContent kind="document" config={{}} ref={bridge.contentRef} {...bridge.contentProps} />;
    }
    await render(<Holder />);
    await act(async () => mockContent.register());

    await act(async () => {
      content().onRequest({ type: 'slash', query: '', rect: { x: 0, y: 0, width: 1, height: 18 } });
      held.bridge?.dismissRequest();
    });

    expect(mockContent.runs).toEqual([['dismissRequest', { type: 'slash' }]]);
    expect(held.bridge?.request).toBeNull();
  });
});
