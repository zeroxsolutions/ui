import { render, screen, userEvent } from '@testing-library/react-native';
import type { JsonNode } from 'test-renderer';
import type { MenuItemSnapshot } from '@/components/editor/web/editor/native/content-bridge';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from './editor-menu';

const item = (id: string, label: string, state: Partial<MenuItemSnapshot> = {}): MenuItemSnapshot => ({
  id,
  label,
  keywords: [],
  can: true,
  ...state,
});

/** The roles drawn under `node`, in the order a screen reader meets them. */
function rolesIn(node: JsonNode | JsonNode[] | null): string[] {
  if (node === null || typeof node === 'string') return [];
  if (Array.isArray(node)) return node.flatMap(rolesIn);
  const own = typeof node.props.role === 'string' ? [node.props.role] : [];
  return [...own, ...node.children.flatMap(rolesIn)];
}

/** The names of the groups drawn under `node`, in order. */
function groupsIn(node: JsonNode | JsonNode[] | null): string[] {
  if (node === null || typeof node === 'string') return [];
  if (Array.isArray(node)) return node.flatMap(groupsIn);
  const own = node.props.role === 'group' ? [String(node.props['aria-label'])] : [];
  return [...own, ...node.children.flatMap(groupsIn)];
}

/** A menu of `items`, each row recording its id in `pressed` as it is pressed. */
async function renderMenu(items: MenuItemSnapshot[], pressed: string[] = []): Promise<void> {
  await render(
    <EditorMenu>
      <EditorMenuList label="Blocks" items={items}>
        {(row) => <EditorMenuItem item={row} onPress={() => pressed.push(row.id)} />}
      </EditorMenuList>
    </EditorMenu>,
  );
}

describe('EditorMenu', () => {
  it('runs the pressed item', async () => {
    const pressed: string[] = [];
    await renderMenu([item('h1', 'Heading 1'), item('blockquote', 'Quote')], pressed);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Quote' }));

    expect(pressed).toEqual(['blockquote']);
  });

  it('heads each group with its name, in the order the items come', async () => {
    await renderMenu([
      item('h1', 'Heading 1', { group: 'Basic' }),
      item('table', 'Table', { group: 'Advanced' }),
      item('blockquote', 'Quote', { group: 'Basic' }),
    ]);

    expect(groupsIn(screen.toJSON())).toEqual(['Basic', 'Advanced', 'Basic']);
    expect(screen.getByLabelText('Blocks')).toHaveProp('role', 'list');
  });

  it('disables an item that cannot run and says why', async () => {
    const pressed: string[] = [];
    await renderMenu([item('up', 'Move up', { can: false, disabledReason: 'Already at the top' })], pressed);

    const row = screen.getByRole('button', { name: 'Move up' });
    expect(row).toBeDisabled();
    expect(screen.getByText('Already at the top')).toBeOnTheScreen();
    await userEvent.setup().press(row);
    expect(pressed).toEqual([]);
  });

  it('shows a checkbox item as checked while it holds at the caret', async () => {
    await renderMenu([
      item('wrap', 'Wrap lines', { checkbox: true, active: true }),
      item('numbers', 'Line numbers', { checkbox: true, active: false }),
    ]);

    expect(screen.getByRole('checkbox', { name: 'Wrap lines' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Line numbers' })).not.toBeChecked();
  });

  it('draws a rule before an item that opens a group of its own', async () => {
    await renderMenu([item('duplicate', 'Duplicate'), item('delete', 'Delete', { separatorBefore: true })]);

    expect(rolesIn(screen.toJSON()).filter((role) => role !== 'list')).toEqual(['button', 'separator', 'button']);
  });

  it('says what it is given while it offers nothing', async () => {
    await render(
      <EditorMenu>
        <EditorMenuEmpty>No matching blocks</EditorMenuEmpty>
      </EditorMenu>,
    );

    expect(screen.getByText('No matching blocks')).toBeOnTheScreen();
  });
});
