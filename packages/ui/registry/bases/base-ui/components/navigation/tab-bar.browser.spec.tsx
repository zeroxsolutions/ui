import { useState, type ComponentProps, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TabBar, TabBarIcon, TabBarIndicator, TabBarItem, TabBarLabel, type TabBarLabels } from './tab-bar';

function bar(props: Partial<ComponentProps<typeof TabBar>> = {}): ReactNode {
  return (
    <TabBar aria-label="Main" {...props}>
      <TabBarItem href="/home" active>
        <TabBarIndicator>
          <TabBarIcon>
            <svg width={24} height={24} />
          </TabBarIcon>
        </TabBarIndicator>
        <TabBarLabel>Home</TabBarLabel>
      </TabBarItem>
      <TabBarItem href="/inbox">
        <TabBarIndicator>
          <TabBarIcon>
            <svg width={24} height={24} />
          </TabBarIcon>
        </TabBarIndicator>
        <TabBarLabel>Inbox</TabBarLabel>
      </TabBarItem>
    </TabBar>
  );
}

/** A bar whose pressed item becomes the active one, as a router's path makes it. */
function RoutedBar({ name }: { name: string }): ReactNode {
  const [active, setActive] = useState('home');
  return (
    <TabBar aria-label={name}>
      {['home', 'inbox'].map((id) => (
        <TabBarItem key={id} href={`#${id}`} active={id === active} onClick={() => setActive(id)}>
          <TabBarLabel>{id}</TabBarLabel>
        </TabBarItem>
      ))}
    </TabBar>
  );
}

describe('TabBar', () => {
  it('marks the pressed item current in each of two bars a host places apart', async () => {
    await render(
      <>
        <header>
          <RoutedBar name="Main" />
        </header>
        <footer>
          <RoutedBar name="Sections" />
        </footer>
      </>,
    );

    for (const name of ['Main', 'Sections']) {
      const bar = page.getByRole('navigation', { name });
      await userEvent.click(bar.getByRole('link', { name: 'inbox' }), { timeout: 3_000 });

      await expect.element(bar.getByRole('link', { name: 'inbox' })).toHaveAttribute('aria-current', 'page');
      await expect.element(bar.getByRole('link', { name: 'home' })).not.toHaveAttribute('aria-current');
    }
  });
});

/** Whether a reader sees the label's text: a visually hidden label is clipped to a pixel. */
function seen(name: string): boolean {
  const { width, height } = page.getByRole('link', { name }).getByText(name).element().getBoundingClientRect();
  return width > 1 && height > 1;
}

describe('TabBar labels', () => {
  it.each([
    [undefined, { Home: true, Inbox: true }],
    ['always', { Home: true, Inbox: true }],
    ['selected', { Home: true, Inbox: false }],
    ['none', { Home: false, Inbox: false }],
  ] as const)('with labels=%s shows %o, and every link keeps its name', async (labels, shown) => {
    await render(bar(labels === undefined ? {} : { labels: labels as TabBarLabels }));

    await expect.element(page.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Inbox' })).toBeVisible();
    expect({ Home: seen('Home'), Inbox: seen('Inbox') }).toEqual(shown);
  });
});
