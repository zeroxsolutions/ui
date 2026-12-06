import { useState, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent, type Locator } from 'vitest/browser';
import { card as cardBlock } from '@zeroxsolutions/editor-core/blocks/index';
import {
  defineFeature,
  type DocJSON,
  type EditorFeature,
  type IEditor,
  type NodeJSON,
} from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile, smsProfile, type EditorEmailBlock } from '@zeroxsolutions/editor-core/profiles/index';
import {
  defineEmailBlock,
  items,
  link,
  number,
  plainText,
  richText,
} from '@zeroxsolutions/editor-core/template/email/index';
import '../../../../../../test/nova-style.css';
import '../../styles.css';
import { centreOf, glide, mouse, pressAt, type Point } from '../../../../../../test/pointer';
import { moveOntoTooltipOf, openTooltipOf, tooltip } from '../../../../../../test/tooltip';
import { EmailEditor } from '../../profiles/email/email-editor';
import { SmsEditor } from '../../profiles/sms/sms-editor';
import { card } from '../features/card/card';
import { columns } from '../features/columns/index';
import { image } from '../features/image/index';
import { section } from '../features/section/section';
import { standardKit } from '../features/index';
import { DocumentEditor } from '../react/document-editor';

const line = (text: string): NodeJSON => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const WORDS = 'harbor lantern tide anchor compass mooring '.repeat(6).trim();

const blocks: DocJSON = {
  type: 'doc',
  content: [
    line(WORDS),
    line(WORDS),
    { type: 'image', attrs: { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'Bay', width: 0.5 } },
    line(WORDS),
    {
      type: 'columns',
      attrs: { ratio: [4, 4, 4] },
      content: [
        { type: 'column', content: [line('Left lane')] },
        { type: 'column', content: [line('Right lane')] },
        { type: 'column', content: [line('Third lane')] },
      ],
    },
    line(WORDS),
    { type: 'section', attrs: { background: 'muted' }, content: [line('In the section')] },
    line(WORDS),
    { type: 'card', attrs: { heading: 'Offer', text: 'Come by', buttonLabel: 'Go', buttonHref: 'https://x.test' } },
    line(WORDS),
  ],
};

const features: EditorFeature[] = [
  standardKit({ layout: { types: { image: ['align', 'width'] } } }),
  image(),
  columns(),
  section(),
  card(cardBlock),
];

/** An item the block menu offers and cannot run, so it names why. */
const locked = defineFeature({
  id: 'locked',
  blockMenu: [{ id: 'locked', title: 'Lock', command: 'focus', disabledReason: () => 'Locked by the template' }],
});

async function mountDocument(drawn = features): Promise<IEditor> {
  let ready: IEditor | undefined;
  await render(
    <div className="style-nova px-20 py-24">
      <DocumentEditor features={drawn} content={blocks} onReady={(editor) => (ready = editor)} />
    </div>,
  );
  return vi.waitFor(() => {
    if (!ready) throw new Error('the editor is not ready');
    return ready;
  });
}

const offer = defineEmailBlock({
  type: 'offer',
  label: 'Offer',
  description: 'An offer',
  fields: { text: richText(), href: link() },
  attributes: { size: number({ min: 1, max: 3, default: 2 }) },
  render: ({ fields }, h) => h.text({ markup: fields.text }),
  sample: { fields: { text: '{{name}} said it', href: 'https://x.test' }, variableTypes: { name: 'string' } },
});

const social = defineEmailBlock({
  type: 'social',
  label: 'Social',
  fields: {
    links: items({ fields: { label: plainText({ required: true }), href: link({ required: true }) }, min: 1, max: 3 }),
  },
  render: (_view, h) => h.divider(),
  sample: { fields: { links: [{ label: '{{name}}', href: 'https://x.test' }] }, variableTypes: { name: 'string' } },
});

const profile = emailProfile({
  variables: [{ name: 'name', type: 'string', label: 'Name', sampleValue: 'Lan' }],
  blocks: [offer, social],
});

const paragraph = (id: string, text: string): EditorEmailBlock => ({
  id,
  key: id,
  type: 'paragraph',
  attributes: {},
  content: { text },
});

const letter: EditorEmailBlock[] = [
  paragraph('p1', WORDS),
  paragraph('p2', `${WORDS} {{nobody}}`),
  {
    id: 'o1',
    key: 'o1',
    type: 'offer',
    attributes: {},
    content: { text: 'Kind words', href: 'https://x.test' },
  } as EditorEmailBlock,
  paragraph('p3', WORDS),
  {
    id: 's1',
    key: 's1',
    type: 'social',
    attributes: {},
    content: {
      links: [
        { label: 'One', href: 'https://one.test' },
        { label: 'Two', href: 'https://two.test' },
      ],
    },
  } as unknown as EditorEmailBlock,
  paragraph('p4', WORDS),
  {
    id: 'c1',
    key: 'c1',
    type: 'card',
    attributes: {},
    content: {
      image: 'https://x.test/h.png',
      alt: 'Bay',
      heading: 'Hello',
      text: 'Soon',
      buttonLabel: 'Go',
      buttonHref: 'https://x.test',
    },
  } as EditorEmailBlock,
  paragraph('p5', WORDS),
  {
    id: 'f1',
    key: 'f1',
    type: 'legalFooter',
    attributes: {},
    content: { sender: 'You joined.', address: '1 Road', unsubscribe: 'https://x.test' },
  } as EditorEmailBlock,
];

function Email(): ReactNode {
  const [value, setValue] = useState(letter);
  return (
    <div className="style-nova px-12 py-24">
      <EmailEditor label="Body" profile={profile} blocks={[offer, social]} value={value} onChange={setValue} />
    </div>
  );
}

const texts = smsProfile({ variables: [{ name: 'code', type: 'string', label: 'code', sampleValue: '482913' }] });

function Sms(): ReactNode {
  const [value, setValue] = useState(`${WORDS} {{nobody}}`);
  return (
    <div className="style-nova px-12 py-24">
      <SmsEditor label="Message" profile={texts} value={value} onChange={setValue} />
    </div>
  );
}

/** What lies under the tooltip at `point`. */
const under = ({ x, y }: Point) =>
  document.elementsFromPoint(x, y).find((each) => !tooltip().element().parentElement?.contains(each)) as
    | HTMLElement
    | undefined;

const writable = (element: HTMLElement | undefined) =>
  element !== undefined && element.isContentEditable && element.closest('button, label') === null;

/** How many popovers, dialogs and menus are open. */
const popups = () => document.querySelectorAll('[data-slot$=popover][data-open], [role=dialog], [role=menu]').length;

/** A corner of the page nothing is drawn in. */
const NOWHERE: Point = { x: 4, y: 690 };

/** Holds the tooltip of `control` to what each place owes it: hoverable, dismissible, never in the text's way. */
async function expectTooltipKept(control: Locator): Promise<void> {
  const focus = document.activeElement;
  const opened = popups();

  const on = await moveOntoTooltipOf(control);
  await expect.element(tooltip(), { message: 'stays open under the pointer' }).toBeVisible();
  const text = writable(under(on));
  expect(tooltip().element().contains(document.elementFromPoint(on.x, on.y)), 'takes the pointer').toBe(!text);

  await userEvent.keyboard('{Escape}');
  await mouse('hover', on);
  await expect.element(tooltip(), { message: 'closes on Escape' }).not.toBeInTheDocument();
  expect(document.activeElement, 'Escape moves no focus').toBe(focus);
  expect(popups(), 'Escape closes nothing else').toBe(opened);

  await mouse('hover', NOWHERE);
  await glide(await moveOntoTooltipOf(control), NOWHERE);
  await expect.element(tooltip(), { message: 'closes away from both' }).not.toBeInTheDocument();

  await pressAt(await moveOntoTooltipOf(control));
  if (text) await vi.waitFor(() => expect((document.activeElement as HTMLElement).isContentEditable).toBe(true));
  else expect(document.activeElement, 'a press moves no focus').toBe(focus);
}

beforeEach(async () => {
  await page.viewport(1000, 700);
  onTestFinished(() => page.viewport(414, 896));
  await mouse('hover', NOWHERE);
});

const blockBar = () => page.getByRole('toolbar', { name: 'Block layout' });
const blockControls = () => page.getByTestId('email-block-controls').getByRole('button');

/** The control of `name` in the toolbar of the block holding `text`. */
const inBarOf = (text: string, name: string) => async (): Promise<Locator> => {
  await mountDocument();
  await userEvent.click(page.getByText(text));
  return blockBar().getByRole('button', { name });
};

const ofImage = (name: string) => async (): Promise<Locator> => {
  await mountDocument();
  await userEvent.hover(page.getByTestId('block-layout').first());
  await userEvent.click(page.getByRole('button', { name: 'Block handle' }));
  await userEvent.keyboard('{Escape}');
  await expect.element(blockBar()).toBeVisible();
  return blockBar().getByRole('button', { name });
};

const inEmail = (control: () => Locator) => async (): Promise<Locator> => {
  await render(<Email />);
  return control();
};

/** The control that removes, first in the popover `opener` opens. */
const inPopoverOf = (opener: () => Locator) => async (): Promise<Locator> => {
  await render(<Email />);
  await userEvent.click(opener());
  await expect.element(page.getByRole('dialog')).toBeVisible();
  await userEvent.click(page.getByRole('dialog').getByRole('heading'));
  return page.getByRole('dialog').getByRole('button').first();
};

/** Where the Escape after the one that closed the tooltip leads. */
type Then = 'the text' | 'its popover closed' | 'nowhere';

const PLACES: [place: string, open: () => Promise<Locator>, then: Then][] = [
  ["an image's Align left", ofImage('Align left'), 'the text'],
  ["an image's Align center", ofImage('Align center'), 'the text'],
  ["an image's Align right", ofImage('Align right'), 'the text'],
  ["an image's Full width", ofImage('Full width'), 'the text'],
  ["columns' Add column", inBarOf('Left lane', 'Add column'), 'the text'],
  ["columns' Remove column", inBarOf('Third lane', 'Remove column'), 'the text'],
  ["columns' Top", inBarOf('Left lane', 'Top'), 'the text'],
  ["columns' Middle", inBarOf('Left lane', 'Middle'), 'the text'],
  ["columns' Bottom", inBarOf('Left lane', 'Bottom'), 'the text'],
  ["a section's background", inBarOf('In the section', 'Background'), 'the text'],
  [
    "a card's address",
    async () => {
      await mountDocument();
      return page.getByRole('button', { name: 'Button link' });
    },
    'nowhere',
  ],
  ["an email block's link", inEmail(() => blockControls().first()), 'nowhere'],
  ["an email block's settings", inEmail(() => blockControls().nth(1)), 'nowhere'],
  [
    "an email card's image",
    inEmail(() => page.getByTestId('card').getByRole('button', { name: /image/i }).first()),
    'nowhere',
  ],
  [
    "an email card's button link",
    inEmail(() => page.getByTestId('card').getByRole('button', { name: /link/i }).first()),
    'nowhere',
  ],
  [
    "an email legal footer's address",
    inEmail(() => page.getByTestId('email-legal-footer').getByRole('button').first()),
    'nowhere',
  ],
  ['the button that removes an address', inPopoverOf(() => blockControls().first()), 'its popover closed'],
  ['an item of an email block', inEmail(() => page.getByTestId('email-block-items-item').first()), 'nowhere'],
  ['the button that adds an item', inEmail(() => page.getByRole('button', { name: /^Add/ }).last()), 'nowhere'],
  [
    'the button that removes an item',
    inPopoverOf(() => page.getByTestId('email-block-items-item').first()),
    'its popover closed',
  ],
  ["an email's problem marker", inEmail(() => page.getByTestId('problem-marker').first()), 'the text'],
  [
    "a message's problem marker",
    async () => {
      await render(<Sms />);
      return page.getByTestId('problem-marker').first();
    },
    'the text',
  ],
  ["an email's variable trigger", inEmail(() => page.getByTestId('variable-menu')), 'nowhere'],
  [
    "a message's variable trigger",
    async () => {
      await render(<Sms />);
      return page.getByTestId('variable-menu');
    },
    'nowhere',
  ],
];

describe('the tooltip under the pointer', () => {
  it.each(PLACES)('is kept for %s', async (_place, open) => {
    await expectTooltipKept(await open());
  });

  it("opens below a message's problem marker, away from the text", async () => {
    await render(<Sms />);
    await openTooltipOf(page.getByTestId('problem-marker').first());
    await expect.element(tooltip()).toHaveAttribute('data-side', 'bottom');
  });

  it("waits 300 to 500 ms on a block's own control, as on a toolbar's", async () => {
    await render(<Email />);
    const control = blockControls().first();
    await expect.element(control).toBeVisible();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    await mouse('hover', centreOf(control.element()));
    vi.advanceTimersByTime(300);
    expect(tooltip().query()).toBeNull();
    vi.advanceTimersByTime(200);
    expect(tooltip().query()).not.toBeNull();
  });
});

describe("the tooltip the keyboard's focus opened", () => {
  it.each(PLACES)('closes alone on the first Escape on %s, the second left to lead where it did', async (...place) => {
    const [, open, then] = place;
    const control = await open();
    await expect.element(control).toBeVisible();
    // A key makes the focus the keyboard's, which is the one that opens a tooltip.
    await userEvent.keyboard('{F2}');
    (control.element() as HTMLElement).focus();
    await expect.element(tooltip()).toBeVisible();
    const opened = popups();

    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).not.toBeInTheDocument();
    expect(document.activeElement, 'the first moves no focus').toBe(control.element());
    expect(popups(), 'the first closes nothing else').toBe(opened);

    await userEvent.keyboard('{Escape}');
    if (then === 'the text') {
      await vi.waitFor(() => expect((document.activeElement as HTMLElement).isContentEditable).toBe(true));
    } else if (then === 'its popover closed') await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    else expect(document.activeElement).toBe(control.element());
  });
});

describe('the tooltip of a block menu item that cannot run', () => {
  it('is kept, its menu left open', async () => {
    await mountDocument([...features, locked]);
    await userEvent.hover(page.getByText(WORDS).first());
    await userEvent.click(page.getByRole('button', { name: 'Block handle' }));
    await expect.element(page.getByRole('menu')).toBeVisible();

    const from = centreOf(page.getByTestId('document-editor-block-menu-reason').element());
    await mouse('hover', { x: from.x, y: from.y + 1 });
    await mouse('hover', from);
    await expect.element(tooltip()).toBeVisible();
    const on = centreOf(tooltip().element());
    await glide(from, on);
    await expect.element(tooltip()).toHaveTextContent('Locked by the template');

    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).not.toBeInTheDocument();
    await expect.element(page.getByRole('menu')).toBeVisible();
  });
});
