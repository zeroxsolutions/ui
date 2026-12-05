import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { ItemTitle } from '@/registry/bases/base-ui/ui/item';
import '../../../../../../test/nova-style.css';
import { EditorMenu, EditorMenuEmpty, EditorMenuItem, EditorMenuList } from './editor-menu';

const fruits = ['Apple', 'Banana', 'Cherry'];

/** A menu a keyboard user reaches by Tab, its rows each picked by `picked`. */
async function mount(picked: (fruit: string) => void = () => {}) {
  await render(
    <div className="style-nova">
      <EditorMenu>
        <EditorMenuList aria-label="Fruits" tabIndex={0}>
          {fruits.map((fruit) => (
            <EditorMenuItem key={fruit} value={fruit} onClick={() => picked(fruit)}>
              <ItemTitle>{fruit}</ItemTitle>
            </EditorMenuItem>
          ))}
        </EditorMenuList>
      </EditorMenu>
    </div>,
  );
}

const list = page.getByRole('listbox', { name: 'Fruits' });
const option = (name: string) => list.getByRole('option', { name });

describe('EditorMenu', () => {
  it('is a named listbox of options', async () => {
    await mount();

    await expect.element(list).toBeVisible();
    for (const fruit of fruits) await expect.element(option(fruit)).toBeVisible();
  });

  it('points its active descendant at the option the arrow keys, Home and End move to', async () => {
    await mount();
    await userEvent.tab();
    await expect.element(list).toHaveFocus();
    await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowDown}');
    await expect.element(list).toHaveAttribute('aria-activedescendant', option('Banana').element().id);
    await userEvent.keyboard('{End}');
    await expect.element(list).toHaveAttribute('aria-activedescendant', option('Cherry').element().id);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(list).toHaveAttribute('aria-activedescendant', option('Apple').element().id);
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(option('Cherry')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Home}');
    await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');
  });

  it('points its active descendant at no option once the highlighted one is no longer drawn', async () => {
    const menu = (shown: string[]) => (
      <EditorMenu>
        <EditorMenuList aria-label="Fruits" tabIndex={0}>
          {shown.map((fruit) => (
            <EditorMenuItem key={fruit} value={fruit}>
              <ItemTitle>{fruit}</ItemTitle>
            </EditorMenuItem>
          ))}
        </EditorMenuList>
      </EditorMenu>
    );
    const screen = await render(menu(fruits));
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(list).toHaveAttribute('aria-activedescendant', option('Banana').element().id);

    await screen.rerender(menu(['Apple', 'Cherry']));

    await expect.element(option('Cherry')).toBeVisible();
    await expect.element(list).not.toHaveAttribute('aria-activedescendant');
  });

  it('picks the option the keys rest on with Enter, and with Space', async () => {
    const picked = vi.fn();
    await mount(picked);
    await userEvent.tab();

    await userEvent.keyboard('{ArrowDown}{Enter}');
    await userEvent.keyboard('{ArrowDown} ');

    expect(picked.mock.calls).toEqual([['Banana'], ['Cherry']]);
  });

  it("runs a host's key handler and takes its ref, its arrow keys still moving the highlight", async () => {
    const keys: string[] = [];
    const host = createRef<HTMLDivElement>();
    await render(
      <EditorMenu>
        <EditorMenuList aria-label="Fruits" tabIndex={0} ref={host} onKeyDown={(event) => keys.push(event.key)}>
          {fruits.map((fruit) => (
            <EditorMenuItem key={fruit} value={fruit}>
              <ItemTitle>{fruit}</ItemTitle>
            </EditorMenuItem>
          ))}
        </EditorMenuList>
      </EditorMenu>,
    );
    await userEvent.tab();

    await userEvent.keyboard('{ArrowDown}');

    await expect.element(option('Banana')).toHaveAttribute('aria-selected', 'true');
    expect(keys).toEqual(['ArrowDown']);
    expect(host.current).toBe(list.element());
  });

  it('highlights the option the pointer moves onto', async () => {
    await mount();

    await userEvent.hover(option('Cherry'));

    await expect.element(option('Cherry')).toHaveAttribute('aria-selected', 'true');
    await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'false');
  });

  it('says what its empty state holds', async () => {
    await render(
      <EditorMenu>
        <EditorMenuEmpty>No fruit</EditorMenuEmpty>
      </EditorMenu>,
    );

    await expect.element(page.getByTestId('editor-menu-empty')).toHaveTextContent('No fruit');
  });

  it('throws, naming the menu, for an item drawn outside one', async () => {
    await expect(
      render(
        <EditorMenuItem value="Apple">
          <ItemTitle>Apple</ItemTitle>
        </EditorMenuItem>,
      ),
    ).rejects.toThrow('EditorMenuItem must be inside EditorMenu');
  });
});
