import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import '../../../../../test/nova-style.css';

import {
  ScrollableList,
  ScrollableListAction,
  ScrollableListContent,
  ScrollableListHeader,
  ScrollableListTitle,
} from './scrollable-list';

const INVOICES = Array.from({ length: 40 }, (_, index) => `Invoice ${index + 1}`);

/** A list of invoices in a frame shorter than its rows, which the content has to scroll. */
async function renderInvoices(): Promise<void> {
  await render(
    <div className="style-nova" style={{ display: 'flex', flexDirection: 'column', height: 240 }}>
      <ScrollableList className="flex-1">
        <ScrollableListHeader>
          <ScrollableListTitle>Invoices</ScrollableListTitle>
          <ScrollableListAction>
            <button type="button">Export</button>
          </ScrollableListAction>
          <p>Paid and open</p>
        </ScrollableListHeader>
        <ScrollableListContent>
          <ul>
            {INVOICES.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </ScrollableListContent>
      </ScrollableList>
    </div>,
  );
}

describe('ScrollableList', () => {
  it('draws the title, the controls and the rows composed in it, and no control of its own', async () => {
    await renderInvoices();

    await expect.element(page.getByRole('heading', { name: 'Invoices' })).toBeVisible();
    await expect.element(page.getByText('Paid and open')).toBeVisible();
    await expect.element(page.getByText('Invoice 1', { exact: true })).toBeVisible();
    expect(
      page
        .getByRole('button')
        .elements()
        .map((button) => button.textContent),
    ).toEqual(['Export']);
  });

  it('scrolls its rows under a header that stays in view', async () => {
    await renderInvoices();
    const last = page.getByText('Invoice 40', { exact: true });
    await expect.element(last).not.toBeInViewport();

    await userEvent.wheel(page.getByText('Invoice 1', { exact: true }), { delta: { y: 5_000 } });

    await expect.element(last).toBeInViewport();
    await expect.element(page.getByRole('heading', { name: 'Invoices' })).toBeInViewport();
  });
});
