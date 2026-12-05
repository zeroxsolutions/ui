import { render, screen, userEvent } from '@testing-library/react-native';
import { DEFAULT_LAYOUT_WORDS } from '@/components/editor/web/editor/document/layout/layout-words';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { AlignPanel } from './align-panel';

const RUNNABLE = {
  'setTextAlign:start': true,
  'setTextAlign:center': true,
  'setTextAlign:end': true,
  'setTextAlign:justify': true,
};

describe('AlignPanel', () => {
  it("aligns text by the host's words", async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ can: RUNNABLE, active: { 'setTextAlign:start': true } });
    await render(
      <AlignPanel
        bridge={bridge}
        messages={{
          layout: {
            ...DEFAULT_LAYOUT_WORDS,
            textAlign: 'Alignement',
            textAligns: { ...DEFAULT_LAYOUT_WORDS.textAligns, start: 'Aligner a gauche', center: 'Centrer' },
          },
        }}
      />,
    );
    expect(screen.getByLabelText('Alignement')).toHaveProp('role', 'radiogroup');
    expect(screen.getByRole('radio', { name: 'Aligner a gauche' })).toBeChecked();

    await user.press(screen.getByRole('radio', { name: 'Centrer' }));

    expect(bridge.runs).toEqual([['setTextAlign', { align: 'center' }]]);
  });

  it('disables an alignment the content cannot take, as an email does justify', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ can: { ...RUNNABLE, 'setTextAlign:justify': false } });
    await render(<AlignPanel bridge={bridge} />);

    expect(screen.getByRole('radio', { name: 'Justify' })).toBeDisabled();
    await user.press(screen.getByRole('radio', { name: 'Justify' }));
    expect(bridge.runs).toEqual([]);
  });
  it('is done once an alignment is chosen', async () => {
    const user = userEvent.setup();
    const onDone = jest.fn();
    await render(<AlignPanel bridge={fakeEditorBridge({ can: RUNNABLE })} onDone={onDone} />);

    await user.press(screen.getByRole('radio', { name: 'Align center' }));

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
