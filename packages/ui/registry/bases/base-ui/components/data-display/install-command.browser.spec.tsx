import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { InstallCommand } from './install-command';

const tab = (name: string) => page.getByRole('tab', { name, exact: true });
const panel = () => page.getByRole('tabpanel');

describe('InstallCommand', () => {
  it('shows the command of the package manager a reader picks, and copies it', async () => {
    await render(<InstallCommand packages={['@harbor/button', '@harbor/card']} command="add" />);
    await expect.element(panel()).toHaveTextContent('pnpm dlx shadcn@latest add @harbor/button @harbor/card');

    await userEvent.click(tab('npm'));
    await expect.element(panel()).toHaveTextContent('npx shadcn@latest add @harbor/button @harbor/card');
    await userEvent.click(page.getByRole('button', { name: 'Copy command' }));

    await expect.element(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await navigator.clipboard.readText()).toBe('npx shadcn@latest add @harbor/button @harbor/card');
  });

  it('sets an app up, with what follows the items', async () => {
    await render(<InstallCommand packages={[]} command="init" args={['--preset', 'nova']} defaultValue="bun" />);

    await expect.element(panel()).toHaveTextContent('bunx --bun shadcn@latest init --preset nova');
  });

  it('quotes an item a shell would read as more than a name', async () => {
    await render(<InstallCommand packages={["https://example.com/r/it's.json?style=nova&base=ui"]} command="add" />);

    await expect
      .element(panel())
      .toHaveTextContent(String.raw`add 'https://example.com/r/it'\''s.json?style=nova&base=ui'`);
  });

  it('shows the package manager the host holds', async () => {
    const onValueChange = vi.fn();
    await render(<InstallCommand packages={['button']} command="add" value="yarn" onValueChange={onValueChange} />);

    await userEvent.click(tab('bun'));

    await expect.element(panel()).toHaveTextContent('yarn dlx shadcn@latest add button');
    expect(onValueChange.mock.calls[0]?.[0]).toBe('bun');
  });
});
