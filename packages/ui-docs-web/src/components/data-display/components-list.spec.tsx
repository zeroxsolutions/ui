import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { TestHost } from '@zeroxsolutions/ui/test/test-host';

import { ComponentsList } from './components-list';

afterEach(cleanup);

/** The category's part of the list, from its heading on. */
function section(category: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 2, name: category });
  const found = heading.closest('section');
  if (!found) throw new Error(`${category} stands in no section`);
  return found;
}

describe('ComponentsList', () => {
  it("links each item to its page's folder: a component under its base, an editor item under editor", () => {
    render(
      <TestHost>
        <ComponentsList writtenDocsPage={(href) => href} />
      </TestHost>,
    );
    expect(screen.getByRole('link', { name: 'Image Preview' }).getAttribute('href')).toBe(
      '/docs/components/base/image-preview',
    );
    expect(screen.getByRole('link', { name: 'Document Editor' }).getAttribute('href')).toBe(
      '/docs/editor/document-editor',
    );
  });

  it('puts the forms of a role together under its name, after the items of their category with no sibling', () => {
    render(
      <TestHost>
        <ComponentsList writtenDocsPage={(href) => href} />
      </TestHost>,
    );
    const navigation = within(section('Navigation'));
    const headings = navigation.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
    expect(headings).toEqual(['Search', 'Nav', 'Pager']);

    const order = navigation.getAllByRole('link').map((link) => link.textContent);
    expect(order.slice(-5)).toEqual(['Tab Bar', 'Link Nav', 'Nav Sheet', 'Text Pager', 'Icon Pager']);
    expect(order.slice(0, -5)).toContain('Grouped Sidebar');
  });

  it('links the forms of a role that another category holds, from both', () => {
    render(
      <TestHost>
        <ComponentsList writtenDocsPage={(href) => href} />
      </TestHost>,
    );
    const seeAlso = (category: string): string[] =>
      within(section(category))
        .getAllByText(/^See also:/)
        .map((line) => line.textContent ?? '');
    expect(seeAlso('Data display')).toContain('See also: Collapsible Card (General)');
    expect(seeAlso('General')).toContain('See also: Pressable Card (Data display), Detail Card (Data display)');
    const link = within(section('General')).getByRole('link', { name: 'Pressable Card' });
    expect(link.getAttribute('href')).toBe('/docs/components/base/pressable-card');
  });

  it('gives no two headings one name', () => {
    render(
      <TestHost>
        <ComponentsList writtenDocsPage={(href) => href} />
      </TestHost>,
    );
    const headings = screen.getAllByRole('heading').map((heading) => heading.textContent);
    expect(headings.filter((heading, at) => headings.indexOf(heading) !== at)).toEqual([]);
  });
});
