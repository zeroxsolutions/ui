import { render, screen, userEvent } from '@testing-library/react-native';
import { TableIcon } from '../../icons/lucide/table-icon';
import { ItemDescription, ItemTitle } from '../../ui/item';
import { EditorMenu, EditorMenuItem, EditorMenuList } from './editor-menu';

describe('EditorMenu', () => {
  it('runs the pressed option', async () => {
    const pressed: string[] = [];
    await render(
      <EditorMenu>
        <EditorMenuList aria-label="Blocks">
          <EditorMenuItem value="h1" aria-label="Heading 1" onPress={() => pressed.push('h1')}>
            <ItemTitle>Heading 1</ItemTitle>
          </EditorMenuItem>
          <EditorMenuItem value="table" icon={TableIcon} aria-label="Table" onPress={() => pressed.push('table')}>
            <ItemTitle>Table</ItemTitle>
            <ItemDescription>Rows and columns</ItemDescription>
          </EditorMenuItem>
        </EditorMenuList>
      </EditorMenu>,
    );

    await userEvent.setup().press(screen.getByRole('button', { name: 'Table' }));

    expect(pressed).toEqual(['table']);
    expect(screen.getByText('Rows and columns')).toBeOnTheScreen();
  });

  it('runs nothing for an option the host disables', async () => {
    const pressed: string[] = [];
    await render(
      <EditorMenu>
        <EditorMenuList aria-label="Blocks">
          <EditorMenuItem value="up" aria-label="Move up" disabled onPress={() => pressed.push('up')}>
            <ItemTitle>Move up</ItemTitle>
          </EditorMenuItem>
        </EditorMenuList>
      </EditorMenu>,
    );

    const option = screen.getByRole('button', { name: 'Move up' });
    expect(option).toBeDisabled();
    await userEvent.setup().press(option);
    expect(pressed).toEqual([]);
  });

  it('says where a part belongs when drawn outside it', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await expect(
        render(
          <EditorMenuItem value="h1" onPress={() => undefined}>
            <ItemTitle>Heading 1</ItemTitle>
          </EditorMenuItem>,
        ),
      ).rejects.toThrow('EditorMenuItem must be inside EditorMenu');
    } finally {
      error.mockRestore();
    }
  });
});
