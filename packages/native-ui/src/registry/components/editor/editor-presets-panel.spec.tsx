import { render, screen, userEvent } from '@testing-library/react-native';
import type { PresetSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { EditorPresetsPanel } from './editor-presets-panel';

const preset = (id: string, label: string, state: Partial<PresetSnapshot> = {}): PresetSnapshot => ({
  id,
  label,
  description: '',
  keywords: [],
  can: true,
  ...state,
});

/** The document's presets, as the content lists them with the panel open: the FAQ fits only atop the document. */
const DOCUMENT_PRESETS: readonly PresetSnapshot[] = [
  preset('two-columns', 'Two columns', { description: 'Two columns, each a heading and text' }),
  preset('faq', 'FAQ', { can: false }),
  preset('callout-button', 'Callout with a button'),
];

/** More presets than the panel lists before it offers a search. */
const MANY_PRESETS: readonly PresetSnapshot[] = [
  ...DOCUMENT_PRESETS,
  preset('header', 'Header'),
  preset('hero', 'Hero'),
  preset('call-to-action', 'Call to action'),
  preset('footer', 'Footer'),
];

/** The commands the author's picks ran, past the panel's searches. */
const picksOf = ({ runs }: { runs: unknown[][] }) => runs.filter(([name]) => name !== 'setPresetQuery');

describe('EditorPresetsPanel', () => {
  it('tells the content it is open while it is drawn, and closed as it goes', async () => {
    const bridge = fakeEditorBridge({ presets: DOCUMENT_PRESETS });
    const drawn = await render(<EditorPresetsPanel bridge={bridge} onDone={jest.fn()} />);
    expect(bridge.runs).toEqual([['setPresetQuery', { query: '' }]]);

    await drawn.unmount();

    expect(bridge.runs).toEqual([
      ['setPresetQuery', { query: '' }],
      ['setPresetQuery', { query: null }],
    ]);
  });

  it("inserts the tapped preset at the caret's top-level position", async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ presets: DOCUMENT_PRESETS });
    const onDone = jest.fn();
    await render(<EditorPresetsPanel bridge={bridge} onDone={onDone} />);

    await user.press(screen.getByRole('button', { name: 'Callout with a button' }));

    expect(picksOf(bridge)).toEqual([['insertPreset', { id: 'callout-button', level: 'top' }]]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('lists a preset that does not fit at the caret, and refuses its tap', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ presets: DOCUMENT_PRESETS });
    const onDone = jest.fn();
    await render(<EditorPresetsPanel bridge={bridge} onDone={onDone} />);
    const faq = screen.getByRole('button', { name: 'FAQ' });

    await user.press(faq);

    expect(faq).toBeDisabled();
    expect(picksOf(bridge)).toEqual([]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('sends the typed search to the content', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ presets: MANY_PRESETS });
    await render(<EditorPresetsPanel bridge={bridge} onDone={jest.fn()} />);

    await user.type(screen.getByLabelText('Search presets'), 'hero');

    expect(bridge.runs.filter(([name]) => name === 'setPresetQuery').at(-1)).toEqual([
      'setPresetQuery',
      { query: 'hero' },
    ]);
  });

  it('offers no search over six presets or fewer, as the web', async () => {
    const bridge = fakeEditorBridge({ presets: DOCUMENT_PRESETS });
    await render(<EditorPresetsPanel bridge={bridge} onDone={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Two columns' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Search presets')).toBeNull();
  });

  it('offers the search once the editor holds more than six presets, though six or fewer are listed, as the web', async () => {
    const bridge = fakeEditorBridge({ presets: DOCUMENT_PRESETS, presetCount: MANY_PRESETS.length });
    await render(<EditorPresetsPanel bridge={bridge} onDone={jest.fn()} />);

    expect(screen.getByLabelText('Search presets')).toBeOnTheScreen();
  });

  it('says no preset fits while the content lists none', async () => {
    const bridge = fakeEditorBridge({ presets: [] });
    await render(<EditorPresetsPanel bridge={bridge} onDone={jest.fn()} />);

    expect(screen.getByText('No presets fit here')).toBeOnTheScreen();
  });
});
