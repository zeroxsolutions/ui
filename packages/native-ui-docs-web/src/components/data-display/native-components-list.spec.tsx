import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { TestHost } from '@zeroxsolutions/ui/test/test-host';

import { NativeComponentsList } from './native-components-list';

afterEach(cleanup);

/** The section's part of the list, from its heading on. */
function section(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 2, name });
  const found = heading.closest('section');
  if (!found) throw new Error(`${name} stands in no section`);
  return found;
}

describe('NativeComponentsList', () => {
  it("puts the forms of a role together under its name, after the section's items with no sibling", () => {
    render(
      <TestHost>
        <NativeComponentsList engine="uniwind" />
      </TestHost>,
    );
    const forms = within(section('Forms'));
    expect(forms.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Form',
      'Language control',
    ]);
    const order = forms.getAllByRole('link').map((link) => link.textContent);
    expect(order.slice(-2)).toEqual(['Language toggle group', 'Language combobox']);
    expect(forms.getByRole('link', { name: 'Language combobox' }).getAttribute('href')).toBe(
      '/native/components/uniwind/language-combobox',
    );
  });

  it('links the forms of a role that another section holds, from both', () => {
    render(
      <TestHost>
        <NativeComponentsList engine="nativewind" />
      </TestHost>,
    );
    expect(within(section('Display')).getByText(/^See also:/).textContent).toBe(
      'See also: Collapsible card (Disclosure)',
    );
    expect(within(section('Disclosure')).getByText(/^See also:/).textContent).toBe(
      'See also: Card (Display), Pressable card (Display), Detail card (Display)',
    );
  });

  it('gives no two headings one name', () => {
    render(
      <TestHost>
        <NativeComponentsList engine="nativewind" />
      </TestHost>,
    );
    const headings = screen.getAllByRole('heading').map((heading) => heading.textContent);
    expect(headings.filter((heading, at) => headings.indexOf(heading) !== at)).toEqual([]);
  });

  it("puts a primitive named as the role it is the plain form of under the role's heading", () => {
    render(
      <TestHost>
        <NativeComponentsList engine="nativewind" />
      </TestHost>,
    );
    const forms = (role: string): (string | null)[] => {
      const group = screen.getByRole('heading', { level: 3, name: role }).parentElement;
      if (!group) throw new Error(`${role} stands in nothing`);
      return within(within(group).getByRole('list'))
        .getAllByRole('link')
        .map((link) => link.textContent);
    };
    expect(forms('Card')).toEqual(['Card', 'Pressable card', 'Detail card']);
    expect(forms('Code block')).toEqual(['Code Block', 'Code card']);
    expect(forms('Form')).toEqual(['Form', 'Record field group']);
    expect(forms('Message')).toEqual(['Message', 'Chat message']);
  });
});
