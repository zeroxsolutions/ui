import type { ReactNode } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { drawnControls, layOutAt, outOfReach } from '../../../../../test/reach';
import '../../../../../test/visual.css';
import { PLATFORM_STYLES } from '../../../../../src/site/constants/platform-styles';
import { TestHost } from '../../../../../src/test/test-host';

import { SearchIcon } from '../../icons/lucide/search-icon';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { SidebarProvider } from '../../ui/sidebar';
import { LinkNav } from '../navigation/link-nav';
import { ThemeToggle } from '../general/theme-toggle';
import {
  NavSheet,
  NavSheetContent,
  NavSheetHeader,
  NavSheetList,
  NavSheetTitle,
  NavSheetTrigger,
} from '../navigation/nav-sheet';

import { SplitHeader, SplitHeaderActions, SplitHeaderBrand, SplitHeaderLabel, SplitHeaderNav } from './split-header';

describe('SplitHeader', () => {
  it("is the page's banner, whose brand is the host's own link", async () => {
    const onClick = vi.fn();
    await render(
      <TestHost>
        <SplitHeader>
          <SplitHeaderBrand href="/" onClick={onClick}>
            Harbor
          </SplitHeaderBrand>
          <SplitHeaderNav>
            <a href="/guide">Guide</a>
          </SplitHeaderNav>
          <SplitHeaderActions>
            <button type="button">Sign in</button>
          </SplitHeaderActions>
        </SplitHeader>
      </TestHost>,
    );
    const header = page.getByRole('banner');
    // TestHost's link cancels the navigation a plain anchor would make, so the page is still here to assert on.
    await userEvent.click(header.getByRole('link', { name: 'Harbor' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await expect.element(header.getByRole('link', { name: 'Guide' })).toBeVisible();
    await expect.element(header.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  it('refuses a brand with no host above it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(<SplitHeaderBrand href="/">Harbor</SplitHeaderBrand>)).rejects.toThrow(
      'useHost needs a HostProvider',
    );
  });
});

describe('SplitHeader on a narrow phone', () => {
  const { innerWidth, innerHeight } = window;
  const pressed = vi.fn<(name: string) => void>();
  const setTheme = vi.fn();
  const header = page.getByRole('banner');
  const brand = header.getByRole('link', { name: 'Harbor' });
  const menu = header.getByRole('button', { name: 'Menu' });

  afterEach(async () => {
    document.documentElement.classList.remove('style-nova');
    pressed.mockClear();
    setTheme.mockClear();
    await page.viewport(innerWidth, innerHeight);
  });

  async function renderAt(width: number, { menuLabel, action }: { menuLabel: ReactNode; action: string }) {
    document.documentElement.classList.add('style-nova');
    await layOutAt(width);
    await render(
      <TestHost setTheme={setTheme}>
        <SidebarProvider>
          <SplitHeader>
            <SplitHeaderBrand href="/" onClick={() => pressed('brand')}>
              <SearchIcon aria-hidden />
              <SplitHeaderLabel>Harbor</SplitHeaderLabel>
            </SplitHeaderBrand>
            <SplitHeaderNav>
              <NavSheet items={[{ name: 'Guide', url: '/guide' }]}>
                <NavSheetTrigger>{menuLabel}</NavSheetTrigger>
                <NavSheetContent>
                  <NavSheetHeader>
                    <NavSheetTitle>Sections</NavSheetTitle>
                  </NavSheetHeader>
                  <NavSheetList />
                </NavSheetContent>
              </NavSheet>
            </SplitHeaderNav>
            <SplitHeaderActions>
              <Button size="sm" onClick={() => pressed('action')}>
                {action}
              </Button>
              <ThemeToggle />
            </SplitHeaderActions>
          </SplitHeader>
        </SidebarProvider>
      </TestHost>,
    );
    await expect
      .poll(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      .toBeLessThanOrEqual(0);
  }

  it.each([
    {
      menu: 'a menu whose word gives way',
      menuLabel: <SplitHeaderLabel>Menu</SplitHeaderLabel>,
      action: 'Open your account',
    },
    { menu: 'a menu that keeps its word', menuLabel: 'Menu', action: 'Your account' },
  ])('keeps every control in reach at 320px, beside $menu', async (at) => {
    await renderAt(320, at);

    await userEvent.click(brand);
    await userEvent.click(header.getByRole('button', { name: at.action }));
    await userEvent.click(header.getByRole('button', { name: 'Toggle theme' }));
    expect(pressed.mock.calls.flat()).toEqual(['brand', 'action']);
    expect(setTheme).toHaveBeenCalledWith('dark');

    await userEvent.click(menu);
    await expect.element(page.getByRole('dialog').getByRole('link', { name: 'Guide' })).toBeVisible();
  });

  it("gives up the nav's word before the brand's", async () => {
    await renderAt(320, { menuLabel: <SplitHeaderLabel>Menu</SplitHeaderLabel>, action: 'Your account' });

    await expect.element(brand.getByText('Harbor', { exact: true })).toBeInViewport();
    await expect.element(menu.getByText('Menu', { exact: true })).not.toBeInViewport();
  });
});

const pressed = vi.fn<(name: string) => void>();
const icon = (name: string): ReactNode => (
  <Button variant="ghost" size="icon" aria-label={name} onClick={() => pressed(name)}>
    <SearchIcon aria-hidden />
  </Button>
);
const word = (name: string): ReactNode => (
  <Button variant="ghost" size="sm" onClick={() => pressed(name)}>
    {name}
  </Button>
);
const brand = (name: string, mark: ReactNode = <SearchIcon aria-hidden />): ReactNode => (
  <SplitHeaderBrand href="/" onClick={() => pressed(name)}>
    {mark}
    <SplitHeaderLabel>{name}</SplitHeaderLabel>
  </SplitHeaderBrand>
);
const labelled = (name: string): ReactNode => (
  <Button variant="ghost" onClick={() => pressed(name)}>
    <SearchIcon aria-hidden />
    <SplitHeaderLabel>{name}</SplitHeaderLabel>
  </Button>
);
const menu = <div>{labelled('Menu')}</div>;

/** Headers whose controls fit a 320px phone in every style once their words have given way. */
const HEADERS: Record<string, ReactNode> = {
  'two controls in the nav and two actions': (
    <>
      {brand('Harbor')}
      <SplitHeaderNav>
        {menu}
        {word('Blog')}
      </SplitHeaderNav>
      <SplitHeaderActions>
        {icon('Search')}
        {icon('Account')}
      </SplitHeaderActions>
    </>
  ),
  'a menu after the plain control, in a nav of three': (
    <>
      {brand('Harbor')}
      <SplitHeaderNav>
        {icon('Back')}
        {menu}
        {labelled('Parts')}
      </SplitHeaderNav>
      <SplitHeaderActions>{icon('Search')}</SplitHeaderActions>
    </>
  ),
  'a wide mark and a rigid action': (
    <>
      {brand('Harbor', <span aria-hidden className="block size-16 shrink-0" />)}
      <SplitHeaderActions>
        {word('Sign in')}
        {icon('Search')}
      </SplitHeaderActions>
    </>
  ),
  'a long name and several actions': (
    <>
      {brand('Harbor Shipping Records of the North')}
      <SplitHeaderActions>
        {word('Log in')}
        {icon('Search')}
        {icon('Help')}
      </SplitHeaderActions>
    </>
  ),
  'an action that holds a label': (
    <>
      {brand('Harbor Shipping Records of the North')}
      <SplitHeaderActions>
        {labelled('Account')}
        {icon('Search')}
      </SplitHeaderActions>
    </>
  ),
  'a menu sheet beside a rigid control': (
    <>
      {brand('Harbor')}
      <SplitHeaderNav>
        <NavSheet items={[]}>
          <NavSheetTrigger>
            <SplitHeaderLabel>Menu</SplitHeaderLabel>
          </NavSheetTrigger>
        </NavSheet>
        {word('Blog')}
      </SplitHeaderNav>
      <SplitHeaderActions>
        {icon('Search')}
        {icon('Account')}
      </SplitHeaderActions>
    </>
  ),
};

const parts = (
  <LinkNav items={Array.from({ length: 5 }, (_, index) => ({ name: `Part ${index}`, url: `/${index}` }))} />
);

/** Resolves once what the last input scrolled, if anything, is drawn. */
const twoFrames = () => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));

/** The bar and its controls in `children`, at `width` in `style`. */
async function bar(children: ReactNode, style: string): Promise<Element> {
  document.documentElement.classList.add(`style-${style}`);
  await render(
    <TestHost>
      <SidebarProvider>
        <SplitHeader>{children}</SplitHeader>
      </SidebarProvider>
    </TestHost>,
  );
  const row = page.getByRole('banner').element().firstElementChild;
  if (!row) throw new Error('the header has no row');
  return row;
}

// A font that lands after the first measure changes every width.
beforeAll(async () => {
  await document.fonts.load('16px "Geist Variable"');
});

describe.each(PLATFORM_STYLES.web)('SplitHeader in any host, in %s', (style) => {
  const { innerWidth, innerHeight } = window;

  afterEach(async () => {
    document.documentElement.classList.remove(`style-${style}`);
    document.documentElement.removeAttribute('dir');
    document.documentElement.style.removeProperty('--header-height');
    pressed.mockClear();
    await page.viewport(innerWidth, innerHeight);
  });

  it.each(Object.entries(HEADERS))('keeps every control of %s in reach', { timeout: 60_000 }, async (_, children) => {
    const row = await bar(children, style);
    const wrong: string[] = [];
    for (const width of [320, 340, 360, 375, 400, 480, 560, 640, 1280]) {
      await layOutAt(width);
      wrong.push(...(await outOfReach(row)).map((each) => `${width}: ${each}`));
    }
    expect(wrong).toEqual([]);

    await layOutAt(320);
    const controls = drawnControls(row).filter((each) => each.dataset.slot !== 'nav-sheet-trigger');
    for (const control of controls) await userEvent.click(control);
    expect(pressed).toHaveBeenCalledTimes(controls.length);
  });

  it('cuts no control that is taller than the height the page sets', async () => {
    document.documentElement.style.setProperty('--header-height', '1rem');
    await layOutAt(320);
    const row = await bar(<SplitHeaderActions>{word('Sign in')}</SplitHeaderActions>, style);

    expect(await outOfReach(row)).toEqual([]);
  });

  it.each(['ltr', 'rtl'] as const)('starts its first control where its padding ends, in %s', async (dir) => {
    document.documentElement.dir = dir;
    const row = await bar(brand('Harbor'), style);
    const first = row.firstElementChild;
    for (const width of [320, 640]) {
      await layOutAt(width);
      const { left, right, top, height } = row.getBoundingClientRect();
      const { paddingLeft, paddingRight } = getComputedStyle(row);
      const start = dir === 'ltr' ? left + Number.parseFloat(paddingLeft) : right - Number.parseFloat(paddingRight);
      const inward = dir === 'ltr' ? 1 : -1;
      const held = (x: number) => first?.contains(document.elementFromPoint(x, top + height / 2));
      expect({ width, before: held(start - inward), after: held(start + inward) }).toEqual({
        width,
        before: false,
        after: true,
      });
    }
  });

  it('draws its actions up to where its padding ends, however little stands before them', async () => {
    await layOutAt(1280);
    const row = await bar(
      <>
        {brand('Harbor')}
        <SplitHeaderActions>{word('Sign in')}</SplitHeaderActions>
      </>,
      style,
    );
    const { right, top, height } = row.getBoundingClientRect();
    const end = right - Number.parseFloat(getComputedStyle(row).paddingRight);

    const action = page.getByRole('button', { name: 'Sign in' }).element();
    expect(action.contains(document.elementFromPoint(end - 2, top + height / 2))).toBe(true);
  });

  it('is scrolled along by a reader, by keys', async () => {
    await layOutAt(320);
    await bar(
      <>
        {brand('Harbor')}
        <SplitHeaderNav>
          <LinkNav items={Array.from({ length: 8 }, (_, index) => ({ name: `Part ${index}`, url: `/${index}` }))} />
        </SplitHeaderNav>
        <SplitHeaderActions>{word('Sign in')}</SplitHeaderActions>
      </>,
      style,
    );
    const last = page.getByRole('button', { name: 'Sign in' });
    await expect.element(last).not.toBeInViewport();
    await userEvent.tab();
    await expect.element(page.getByRole('link', { name: 'Harbor' })).toHaveFocus();

    for (let press = 0; press < 25; press++) {
      await userEvent.keyboard('{ArrowRight}');
      await twoFrames();
    }

    await expect.element(last, { timeout: 2_000 }).toBeInViewport({ ratio: 0.98 });
  });

  it('keeps its controls in view of a reader who presses down, beside one that hides a note under itself', async () => {
    await layOutAt(320);
    await bar(
      <SplitHeaderActions>
        {word('Sign in')}
        <span className="absolute top-full block h-96 w-1">A note</span>
      </SplitHeaderActions>,
      style,
    );
    const control = page.getByRole('button', { name: 'Sign in' });
    await userEvent.tab();
    await expect.element(control).toHaveFocus();

    for (let press = 0; press < 5; press++) {
      await userEvent.keyboard('{ArrowDown}');
      await twoFrames();
    }

    await expect.element(control, { timeout: 2_000 }).toBeInViewport({ ratio: 0.98 });
  });

  it.each([320, 640, 1280])('scrolls by itself at %ipx when nothing more can give way', async (width) => {
    await layOutAt(width);
    const row = await bar(
      <>
        {brand('Harbor')}
        <SplitHeaderNav>
          {menu}
          <LinkNav items={Array.from({ length: 24 }, (_, index) => ({ name: `Part ${index}`, url: `/${index}` }))} />
        </SplitHeaderNav>
        <SplitHeaderActions>{word('Sign in')}</SplitHeaderActions>
      </>,
      style,
    );

    await expect
      .poll(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      .toBeLessThanOrEqual(0);
    await expect.element(page.getByText('Menu', { exact: true })).not.toBeInViewport();
    for (const name of ['Harbor', 'Menu', 'Sign in']) {
      await userEvent.click(page.getByRole('button', { name }).or(page.getByRole('link', { name })).first());
    }
    expect(pressed.mock.calls.flat()).toEqual(['Harbor', 'Menu', 'Sign in']);
    expect(drawnControls(row)).toHaveLength(27);
  });

  it.each(['ltr', 'rtl'] as const)('keeps the page still beside a control with hidden words, in %s', async (dir) => {
    document.documentElement.dir = dir;
    await layOutAt(320);
    const row = await bar(
      <>
        {brand('Harbor')}
        <SplitHeaderNav>{parts}</SplitHeaderNav>
        <SplitHeaderActions>
          <ThemeToggle />
        </SplitHeaderActions>
      </>,
      style,
    );

    await expect
      .poll(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      .toBeLessThanOrEqual(0);
    expect(drawnControls(row)).toHaveLength(7);
  });

  describe.each(['ltr', 'rtl'] as const)('scrolled to a field and a control wholly in view, in %s', (dir) => {
    const field = page.getByRole('textbox', { name: 'Find' });
    const help = page.getByRole('button', { name: 'Help' });

    async function scrolledBar(): Promise<Element> {
      document.documentElement.dir = dir;
      await layOutAt(320);
      const row = await bar(
        <>
          {brand('Harbor')}
          <SplitHeaderNav>{parts}</SplitHeaderNav>
          <SplitHeaderActions>
            {icon('Help')}
            <Input aria-label="Find" className="w-40 shrink-0" />
            <ThemeToggle />
            {word('Sign in')}
          </SplitHeaderActions>
        </>,
        style,
      );
      field.element().scrollIntoView({ inline: 'center' });
      await expect.element(field).toBeInViewport({ ratio: 0.98 });
      await expect.element(help).toBeInViewport({ ratio: 0.98 });
      expect(row.scrollLeft).not.toBe(0);
      return row;
    }

    it('stays where it is while a reader types in the field', async () => {
      const row = await scrolledBar();
      const { scrollLeft } = row;

      await userEvent.click(field);
      await userEvent.keyboard('harbor shipping');

      await expect.element(field).toHaveValue('harbor shipping');
      await twoFrames();
      expect(row.scrollLeft).toBe(scrollLeft);
    });

    it('stays where it is when a script focuses the control', async () => {
      const row = await scrolledBar();
      const { scrollLeft } = row;

      (help.element() as HTMLElement).focus();

      await expect.element(help).toHaveFocus();
      await twoFrames();
      expect(row.scrollLeft).toBe(scrollLeft);
    });
  });
});
