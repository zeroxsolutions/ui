import { render, screen, userEvent } from '@testing-library/react-native';
import { DEFAULT_TOOLBAR_WORDS } from '@/components/editor/web/editor/native/toolbar-words';
import { fakeEditorBridge } from '../../lib/editor-bridge.testing';
import { BlockTypePanel } from './block-type-panel';

/** What a paragraph can become: everything the panel offers. */
const ON_A_PARAGRAPH = {
  setParagraph: true,
  'setParagraphSize:lead': true,
  'setParagraphSize:small': true,
  'toggleHeading:1': true,
  'toggleHeading:2': true,
  'toggleHeading:3': true,
  toggleBulletList: true,
  toggleOrderedList: true,
  toggleTaskList: true,
  toggleBlockquote: true,
};

describe('BlockTypePanel', () => {
  it('turns the block into a heading and marks the current type as checked', async () => {
    const user = userEvent.setup();
    const bridge = fakeEditorBridge({ can: ON_A_PARAGRAPH, active: { setParagraph: true } });
    const view = await render(<BlockTypePanel bridge={bridge} />);
    expect(screen.getByRole('radio', { name: 'Text' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Heading 2' })).not.toBeChecked();

    await user.press(screen.getByRole('radio', { name: 'Heading 2' }));
    expect(bridge.runs).toEqual([['toggleHeading', { level: 2 }]]);

    await view.rerender(
      <BlockTypePanel bridge={fakeEditorBridge({ can: ON_A_PARAGRAPH, active: { 'toggleHeading:2': true } })} />,
    );
    expect(screen.getByRole('radio', { name: 'Heading 2' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Text' })).not.toBeChecked();
  });

  it('marks a lead paragraph as Lead, and a list item as its list', async () => {
    const view = await render(
      <BlockTypePanel
        bridge={fakeEditorBridge({
          can: ON_A_PARAGRAPH,
          active: { setParagraph: true, 'setParagraphSize:lead': true },
        })}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Lead' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Text' })).not.toBeChecked();

    await view.rerender(
      <BlockTypePanel
        bridge={fakeEditorBridge({ can: ON_A_PARAGRAPH, active: { setParagraph: true, toggleBulletList: true } })}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Bulleted list' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Text' })).not.toBeChecked();
  });

  it('sets Lead and Small on a paragraph only', async () => {
    const user = userEvent.setup();
    const onParagraph = fakeEditorBridge({ can: ON_A_PARAGRAPH, active: { setParagraph: true } });
    const view = await render(<BlockTypePanel bridge={onParagraph} />);

    await user.press(screen.getByRole('radio', { name: 'Lead' }));
    await user.press(screen.getByRole('radio', { name: 'Small text' }));
    expect(onParagraph.runs).toEqual([
      ['setParagraphSize', { size: 'lead' }],
      ['setParagraphSize', { size: 'small' }],
    ]);

    const onHeading = fakeEditorBridge({
      can: { ...ON_A_PARAGRAPH, 'setParagraphSize:lead': false, 'setParagraphSize:small': false },
      active: { 'toggleHeading:1': true },
    });
    await view.rerender(<BlockTypePanel bridge={onHeading} />);
    expect(screen.getByRole('radio', { name: 'Lead' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Small text' })).toBeDisabled();
    await user.press(screen.getByRole('radio', { name: 'Lead' }));
    expect(onHeading.runs).toEqual([]);
  });

  it("names each type in the host's words", async () => {
    await render(
      <BlockTypePanel
        bridge={fakeEditorBridge({ can: ON_A_PARAGRAPH })}
        messages={{ blockTypes: { ...DEFAULT_TOOLBAR_WORDS.blockTypes, heading1: 'Titre 1' } }}
      />,
    );

    expect(screen.getByRole('radio', { name: 'Titre 1' })).toBeOnTheScreen();
  });
  it.each(['Heading 1', 'Lead', 'Small text'])('is done once %s is chosen', async (name) => {
    const user = userEvent.setup();
    const onDone = jest.fn();
    await render(
      <BlockTypePanel
        bridge={fakeEditorBridge({ can: ON_A_PARAGRAPH, active: { setParagraph: true } })}
        onDone={onDone}
      />,
    );

    await user.press(screen.getByRole('radio', { name }));

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
