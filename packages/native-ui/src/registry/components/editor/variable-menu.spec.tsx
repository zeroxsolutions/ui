import { render, screen, userEvent } from '@testing-library/react-native';
import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { VariableMenu } from './variable-menu';

/** An SMS profile's variables, as the content lists them with the menu open. */
const DECLARATIONS: readonly VariableDeclaration[] = [
  { name: 'first_name', label: 'First name', type: 'string' },
  { name: 'link', type: 'url' },
];

/** The commands the author's picks ran, past the menu telling the content it is open. */
const picksOf = ({ runs }: { runs: unknown[][] }) => runs.filter(([name]) => name !== 'setVariablePanel');

describe('VariableMenu', () => {
  it('tells the content it is open while it is drawn, and closed as it goes', async () => {
    const bridge = fakeEditorBridge({ variables: DECLARATIONS });
    const drawn = await render(<VariableMenu bridge={bridge} onDone={jest.fn()} />);
    expect(bridge.runs).toEqual([['setVariablePanel', { open: true }]]);

    await drawn.unmount();

    expect(bridge.runs).toEqual([
      ['setVariablePanel', { open: true }],
      ['setVariablePanel', { open: false }],
    ]);
  });

  it('names each variable by its label or else its name, and inserts the pressed one', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ variables: DECLARATIONS });
    const onDone = jest.fn();
    await render(<VariableMenu bridge={bridge} onDone={onDone} />);

    await user.press(screen.getByRole('button', { name: 'link' }));
    await user.press(screen.getByRole('button', { name: 'First name' }));

    expect(picksOf(bridge)).toEqual([
      ['insertVariable', { name: 'link' }],
      ['insertVariable', { name: 'first_name' }],
    ]);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it("says no variable is found, in the host's words, while the content lists none", async () => {
    await render(
      <VariableMenu bridge={fakeEditorBridge()} messages={{ noVariables: 'Aucune variable' }} onDone={jest.fn()} />,
    );

    expect(screen.getByText('Aucune variable')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
