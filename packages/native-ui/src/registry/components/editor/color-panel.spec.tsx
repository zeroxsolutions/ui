import { render, screen, userEvent, within } from '@testing-library/react-native';
import { DEFAULT_LAYOUT_WORDS } from '@/components/editor/web/editor/document/layout/layout-words';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { ColorPanel } from './color-panel';

/** Every swatch runnable at the caret, the text's colour and background both. */
const RUNNABLE = Object.fromEntries(
  [
    'default',
    'muted',
    'primary',
    'accent',
    'red',
    'orange',
    'amber',
    'green',
    'teal',
    'blue',
    'violet',
    'pink',
  ].flatMap((token) => [
    [`textColor:${token}`, true],
    [`textBackground:${token}`, true],
  ]),
);

describe('ColorPanel', () => {
  it("sets the text colour from a swatch named in the host's words", async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ can: RUNNABLE, active: { 'textColor:default': true } });
    await render(
      <ColorPanel
        bridge={bridge}
        messages={{ layout: { ...DEFAULT_LAYOUT_WORDS, colors: { ...DEFAULT_LAYOUT_WORDS.colors, red: 'Rouge' } } }}
      />,
    );

    await user.press(within(screen.getByLabelText('Text color')).getByRole('radio', { name: 'Rouge' }));

    expect(bridge.runs).toEqual([['setTextColor', { token: 'red' }]]);
  });

  it('removes the colour with None', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ can: RUNNABLE, active: { 'textColor:red': true, 'textBackground:blue': true } });
    await render(<ColorPanel bridge={bridge} />);
    const text = within(screen.getByLabelText('Text color'));
    const background = within(screen.getByLabelText('Background'));
    expect(text.getByRole('radio', { name: 'Red' })).toBeChecked();
    expect(background.getByRole('radio', { name: 'Blue' })).toBeChecked();

    await user.press(text.getByRole('radio', { name: 'None' }));
    await user.press(background.getByRole('radio', { name: 'None' }));

    expect(bridge.runs).toEqual([
      ['setTextColor', { token: null }],
      ['setTextBackground', { token: null }],
    ]);
  });

  it('disables a swatch the selection cannot take', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ can: { ...RUNNABLE, 'textColor:red': false } });
    await render(<ColorPanel bridge={bridge} />);
    const red = within(screen.getByLabelText('Text color')).getByRole('radio', { name: 'Red' });

    expect(red).toBeDisabled();
    await user.press(red);
    expect(bridge.runs).toEqual([]);
  });
  it('is done once a colour or None is chosen', async () => {
    const user = userEvent.setup();
    const onDone = jest.fn();
    await render(<ColorPanel bridge={fakeEditorBridge({ can: RUNNABLE })} onDone={onDone} />);

    await user.press(within(screen.getByLabelText('Text color')).getByRole('radio', { name: 'Red' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    await user.press(within(screen.getByLabelText('Background')).getByRole('radio', { name: 'None' }));
    expect(onDone).toHaveBeenCalledTimes(2);
  });
});
