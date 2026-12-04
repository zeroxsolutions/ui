import { render, screen, userEvent, within } from '@testing-library/react-native';
import type { BlockLayoutAtCaret } from '@/components/editor/web/editor/native/content-bridge';
import type { ChromeRequest } from '@/components/editor/web/editor/native/protocol';
import { fakeEditorBridge, type FakeEditorBridgeState } from '../../lib/editor-bridge.testing';
import { LayoutPanel } from './layout-panel';

/** The content's request for the toolbar of the block of `kind` at 12. */
const requestFor = (kind: Extract<ChromeRequest, { type: 'block-toolbar' }>['kind']): ChromeRequest => ({
  type: 'block-toolbar',
  pos: 12,
  kind,
  rect: { x: 0, y: 0, width: 100, height: 40 },
});

const IMAGE: BlockLayoutAtCaret = { pos: 12, type: 'image', align: 'start', width: 0.5 };

const IMAGE_CAN = {
  'setBlockLayout:align:start': true,
  'setBlockLayout:align:center': true,
  'setBlockLayout:align:end': true,
  'setBlockLayout:width:full': true,
  'setBlockLayout:width:none': true,
};

/** Draws the panel on a bridge holding `state`, and answers the bridge and the panel's `onDone`. */
async function renderPanel(state: FakeEditorBridgeState) {
  const bridge = fakeEditorBridge(state);
  const onDone = jest.fn();
  await render(<LayoutPanel bridge={bridge} onDone={onDone} />);
  return { bridge, onDone };
}

describe('LayoutPanel', () => {
  it("sets an image's alignment", async () => {
    const user = userEvent.setup();
    const { bridge, onDone } = await renderPanel({ request: requestFor('image'), layout: IMAGE, can: IMAGE_CAN });
    expect(screen.getByRole('radio', { name: 'Align left' })).toBeChecked();

    await user.press(screen.getByRole('radio', { name: 'Align center' }));

    expect(bridge.runs).toEqual([['setBlockLayout', { pos: 12, layout: { align: 'center' } }]]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('sets full width', async () => {
    const user = userEvent.setup();
    const { bridge } = await renderPanel({ request: requestFor('image'), layout: IMAGE, can: IMAGE_CAN });

    await user.press(screen.getByRole('button', { name: 'Full width' }));

    expect(bridge.runs).toEqual([['setBlockLayout', { pos: 12, layout: { width: 'full' } }]]);
  });

  it('sets a two-column ratio', async () => {
    const user = userEvent.setup();
    const { bridge, onDone } = await renderPanel({
      request: requestFor('columns'),
      layout: { pos: 12, type: 'columns', columns: { ratio: [1, 1] } },
      can: {
        'setColumnsLayout:ratio:1,1': true,
        'setColumnsLayout:ratio:2,1': true,
        'setColumnsLayout:ratio:1,2': true,
      },
    });
    const widths = screen.getByLabelText('Column widths');
    expect(within(widths).getByRole('radio', { name: '50%, 50%' })).toBeChecked();
    // Only the ratios of as many lanes as the block holds.
    expect(within(widths).queryByRole('radio', { name: '50%, 25%, 25%' })).toBeNull();

    await user.press(within(widths).getByRole('radio', { name: '67%, 33%' }));

    expect(bridge.runs).toEqual([['setColumnsLayout', { pos: 12, ratio: [2, 1] }]]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('adds a lane and stays open for the next', async () => {
    const user = userEvent.setup();
    const { bridge, onDone } = await renderPanel({
      request: requestFor('columns'),
      layout: { pos: 12, type: 'columns', columns: { ratio: [1, 1] } },
      can: { 'setColumnsLayout:lanes:3': true },
    });

    await user.press(screen.getByRole('button', { name: 'Add column' }));

    expect(bridge.runs).toEqual([['setColumnsLayout', { pos: 12, lanes: 3, ratio: [1, 1, 1] }]]);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('resets table widths', async () => {
    const user = userEvent.setup();
    const { bridge, onDone } = await renderPanel({
      request: requestFor('table'),
      layout: { pos: 12, type: 'table', table: { columnWidths: [0.3, 0.7] } },
      can: { 'setTableLayout:reset': true },
    });

    await user.press(screen.getByRole('button', { name: 'Reset column widths' }));

    expect(bridge.runs).toEqual([['setTableLayout', { pos: 12, columnWidths: null }]]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it.each(['table', 'section', 'columns'] as const)(
    'offers no section after a %s, which holds the caret below the top of the document',
    async (kind) => {
      await renderPanel({ request: requestFor(kind), layout: { pos: 12, type: kind }, can: { insertSection: true } });

      expect(screen.queryByRole('button', { name: 'Insert section' })).toBeNull();
    },
  );

  it("sets a section's padding", async () => {
    const user = userEvent.setup();
    const { bridge, onDone } = await renderPanel({
      request: requestFor('section'),
      layout: { pos: 12, type: 'section', section: {} },
      can: { 'setSectionLayout:padding:large': true, 'setSectionLayout:padding:medium': true },
    });
    const padding = screen.getByLabelText('Padding');
    // A section that sets no padding draws a medium one.
    expect(within(padding).getByRole('radio', { name: 'Medium' })).toBeChecked();

    await user.press(within(padding).getByRole('radio', { name: 'Large' }));

    expect(bridge.runs).toEqual([['setSectionLayout', { pos: 12, layout: { padding: 'large' } }]]);
    // A series of padding steps follows one another with the panel open.
    expect(onDone).not.toHaveBeenCalled();
  });

  it('stores no value for the padding a section draws while it sets none', async () => {
    const user = userEvent.setup();
    const { bridge } = await renderPanel({
      request: requestFor('section'),
      layout: { pos: 12, type: 'section', section: { padding: 'large' } },
      can: { 'setSectionLayout:padding:medium': true },
    });

    await user.press(within(screen.getByLabelText('Padding')).getByRole('radio', { name: 'Medium' }));

    expect(bridge.runs).toEqual([['setSectionLayout', { pos: 12, layout: { padding: null } }]]);
  });

  it('offers only what the block takes', async () => {
    const user = userEvent.setup();
    const { bridge } = await renderPanel({
      request: requestFor('image'),
      layout: IMAGE,
      can: { ...IMAGE_CAN, 'setBlockLayout:width:full': false, 'setBlockLayout:align:end': false },
    });

    expect(screen.getByRole('button', { name: 'Full width' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Align right' })).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Full width' }));
    await user.press(screen.getByRole('radio', { name: 'Align right' }));

    expect(bridge.runs).toEqual([]);
  });

  it('inserts a section after the block', async () => {
    const user = userEvent.setup();
    const { bridge, onDone } = await renderPanel({
      request: requestFor('code'),
      layout: { pos: 12, type: 'codeBlock' },
      can: { insertSection: true },
    });

    await user.press(screen.getByRole('button', { name: 'Insert section' }));

    expect(bridge.runs).toEqual([['insertSection', undefined]]);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
