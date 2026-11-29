import type { ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/base-ui/ui/popover';
import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import { VariableTextField } from './variable-text-field';

const declared: VariableDeclaration[] = [{ name: 'tripUrl', type: 'url', label: 'Trip link' }];

interface Probe {
  values: string[];
  commits: string[];
  mismatches: unknown[];
}

/** Hydrates a page holding `place(field)` on the document, as Next.js does: React listens there before any menu. */
function hydrate(place: (field: ReactNode) => ReactNode): Probe {
  const probe: Probe = { values: [], commits: [], mismatches: [] };
  const site = (
    <html suppressHydrationWarning>
      <head suppressHydrationWarning />
      <body suppressHydrationWarning>
        {place(
          <VariableTextField
            value="Go"
            onValueChange={(next) => probe.values.push(next)}
            onCommit={(next) => probe.commits.push(next)}
            declarations={() => declared}
            label="Label"
          />,
        )}
      </body>
    </html>
  );
  document.body.innerHTML = new DOMParser().parseFromString(renderToString(site), 'text/html').body.innerHTML;
  const root = hydrateRoot(document, site, { onRecoverableError: (error) => probe.mismatches.push(error) });
  onTestFinished(() => root.unmount());
  return probe;
}

const field = page.getByRole('textbox', { name: 'Label' });
const menu = page.getByTestId('trigger-menu');

/** Types `{{tr` at the end of the field and presses Enter once the menu lists the variable. */
async function pickFromMenu(): Promise<void> {
  await userEvent.click(field);
  await userEvent.keyboard('{End} {{{{tr');
  await expect.element(menu).toHaveTextContent('Trip');
  await userEvent.keyboard('{Enter}');
}

// A file of its own: React listens on a document only where no root has been mounted in it before.
describe('VariableTextField on a root hydrated on the document', () => {
  it('leaves Enter to a menu listing a variable', async () => {
    const probe = hydrate((placed) => placed);

    await pickFromMenu();

    await vi.waitFor(() => expect(probe.values.at(-1)).toBe('Go {{tripUrl}}'));
    expect(probe.commits).toEqual([]);
    expect(probe.mismatches).toEqual([]);
  });

  it('leaves Enter to a menu listing a variable, drawn in a popover', async () => {
    const probe = hydrate((placed) => (
      <Popover>
        <PopoverTrigger>Edit</PopoverTrigger>
        <PopoverContent>{placed}</PopoverContent>
      </Popover>
    ));
    await userEvent.click(page.getByRole('button', { name: 'Edit' }));

    await pickFromMenu();

    await vi.waitFor(() => expect(probe.values.at(-1)).toBe('Go {{tripUrl}}'));
    expect(probe.commits).toEqual([]);
    expect(probe.mismatches).toEqual([]);
  });
});
