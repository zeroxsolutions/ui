import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { familyFindings } from './component-families';

const ROOT = resolve(import.meta.dirname, '../..');
const BASE = join(ROOT, 'registry/bases/base-ui');

/** The folders of composed items, demos and the docs site, whose files are each one family. */
const FAMILIES = [
  ...['components', 'editor', 'examples', 'hooks'].map((folder) => join(BASE, folder)),
  join(ROOT, 'src/site'),
];

/** Next.js route files, whose names the framework fixes. */
const ROUTES = new Set(['layout.tsx', 'not-found.tsx', 'page.tsx']);

/** The vendored design system and the generated icons, which no family rule decides. */
const SKIPPED = [join(BASE, 'ui'), join(BASE, 'icons/lucide')];

/** Each `.tsx` source under `directory`; a spec, a route file and the `SKIPPED` folders are none. */
function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return SKIPPED.includes(path) ? [] : sources(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.spec.tsx') && !ROUTES.has(entry.name) ? [path] : [];
  });
}

/**
 * The findings kept on purpose, each `<rule> <path under the package> <name>`, with why the family rules do not
 * decide them.
 */
const KEPT: Record<string, string> = {
  'no-data-slot registry/bases/base-ui/editor/document/ui/chrome-control.tsx ChromeControl':
    'draws no element of its own; the control its render prop draws keeps its own data-slot',
  'no-data-slot registry/bases/base-ui/editor/document/ui/chrome-icon.tsx ChromeIcon':
    'draws the icon component as given, whose own data-slot names it',
  'no-data-slot registry/bases/base-ui/editor/composer/triggers/trigger-layer.tsx TriggerLayer':
    'draws no element of its own; each menu it mounts opens over the page with its own data-slot',
  'no-data-slot registry/bases/base-ui/editor/shared/theme/editor-theme-provider.tsx EditorThemeProvider':
    'draws no element of its own, only the context its children read the theme from',
  'class-const registry/bases/base-ui/examples/email-editor-demo.tsx css':
    'the stylesheet the email renderer inlines into the mail, which no class recipe can hold',
};

/**
 * Where a family still departs from the house rules, each `<rule> <path under the package> <name>`. A task that
 * brings a file to the rules deletes its entries.
 */
const OPEN: readonly string[] = [
  'arrow-component src/site/components/data-display/mdx-components.tsx Callout',
  'arrow-component src/site/components/data-display/mdx-components.tsx CodeTabs',
  'arrow-component src/site/components/data-display/mdx-components.tsx Step',
  'arrow-component src/site/components/data-display/mdx-components.tsx Steps',
  'arrow-component src/site/components/data-display/mdx-components.tsx TabsContent',
  'arrow-component src/site/components/data-display/mdx-components.tsx TabsList',
  'name-off-root src/site/components/data-display/mdx-components.tsx Callout',
  'name-off-root src/site/components/data-display/mdx-components.tsx CodeTabs',
  'name-off-root src/site/components/data-display/mdx-components.tsx HeadingAnchor',
  'name-off-root src/site/components/data-display/mdx-components.tsx Step',
  'name-off-root src/site/components/data-display/mdx-components.tsx Steps',
  'name-off-root src/site/components/data-display/mdx-components.tsx TabsContent',
  'name-off-root src/site/components/data-display/mdx-components.tsx TabsList',
  'name-off-root src/site/components/layout/site-footer.tsx FooterLink',
  'name-off-root src/site/components/navigation/style-picker.tsx StyleRow',
  'no-data-slot registry/bases/base-ui/components/data-display/data-table-column-header.tsx DataTableColumnHeaderAction',
  'no-data-slot registry/bases/base-ui/components/data-display/data-table.tsx DataTablePaginationStep',
  'no-data-slot registry/bases/base-ui/components/data-display/markdown-view.tsx MarkdownViewTaskCheckbox',
  'no-data-slot registry/bases/base-ui/components/data-entry/avatar-picker.tsx AvatarPickerSwatchCheck',
  'no-data-slot registry/bases/base-ui/components/data-entry/emoji-picker.tsx EmojiPicker',
  'no-data-slot registry/bases/base-ui/components/navigation/tab-bar.tsx TabBarItem',
  'no-data-slot src/site/components/data-display/block-frame.tsx BlockFrame',
  'no-data-slot src/site/components/data-display/block-frame.tsx BlockFrameInStyle',
  'no-data-slot src/site/components/data-display/component-source.tsx ComponentSource',
  'no-data-slot src/site/components/data-display/docs-code-card.tsx DocsCodeCard',
  'no-data-slot src/site/components/data-display/example-preview-toolbar.tsx ExamplePreviewToolbarDevice',
  'no-data-slot src/site/components/data-display/example-preview.tsx ExamplePreview',
  'no-data-slot src/site/components/data-display/example-source.tsx ExampleSource',
  'no-data-slot src/site/components/data-display/example-view-link.tsx ExampleViewLink',
  'no-data-slot src/site/components/data-display/home-page-code.tsx HomePageCode',
  'no-data-slot src/site/components/data-display/icon-gallery.tsx IconGallery',
  'no-data-slot src/site/components/data-display/icon-gallery.tsx IconGalleryCode',
  'no-data-slot src/site/components/data-display/mdx-components.tsx Callout',
  'no-data-slot src/site/components/data-display/mdx-components.tsx CodeTabs',
  'no-data-slot src/site/components/data-display/mdx-components.tsx HeadingAnchor',
  'no-data-slot src/site/components/data-display/mdx-components.tsx Step',
  'no-data-slot src/site/components/data-display/mdx-components.tsx Steps',
  'no-data-slot src/site/components/data-display/mdx-components.tsx TabsContent',
  'no-data-slot src/site/components/data-display/mdx-components.tsx TabsList',
  'no-data-slot src/site/components/data-display/registry-example.tsx RegistryExample',
  'no-data-slot src/site/components/data-display/registry-example.tsx RegistryExamplesProvider',
  'no-data-slot src/site/components/data-display/source-code-card.tsx SourceCodeCard',
  'no-data-slot src/site/components/data-display/styled-source.tsx StyledSource',
  'no-data-slot src/site/components/general/page-style.tsx PageStyle',
  'no-data-slot src/site/components/layout/docs-columns.tsx DocsColumns',
  'no-data-slot src/site/components/layout/site-footer.tsx FooterLink',
  'no-data-slot src/site/components/navigation/docs-search.tsx DocsSearch',
  'no-data-slot src/site/components/navigation/docs-search.tsx DocsSearchResultMarks',
  'no-data-slot src/site/components/navigation/docs-search.tsx DocsSearchResults',
  'no-data-slot src/site/components/navigation/docs-toc.tsx DocsToc',
  'no-data-slot src/site/components/navigation/host-link.tsx HostLink',
  'no-data-slot src/site/components/navigation/link-tabs.tsx LinkTabsItem',
  'no-data-slot src/site/components/navigation/link-tabs.tsx LinkTabsItemFromUrl',
  'no-data-slot src/site/components/navigation/mobile-nav.tsx MobileNav',
  'no-data-slot src/site/components/navigation/site-header-nav.tsx SiteHeaderNav',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePicker',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePickerFromUrl',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePickerLabel',
  'no-data-slot src/site/providers/site-nav-provider.tsx SiteNavProvider',
];

describe('the component families', () => {
  const found = FAMILIES.flatMap(sources)
    .flatMap((file) => familyFindings([file]))
    .map(({ rule, file, name }) => `${rule} ${relative(ROOT, file)} ${name}`);

  it('finds no component off the house rules beyond the open list', () => {
    expect(found.filter((entry) => !(entry in KEPT) && !OPEN.includes(entry))).toEqual([]);
  });

  it('keeps no open entry that no longer occurs', () => {
    expect(OPEN.filter((entry) => !found.includes(entry))).toEqual([]);
  });

  it('keeps no entry that no longer occurs', () => {
    expect(Object.keys(KEPT).filter((entry) => !found.includes(entry))).toEqual([]);
  });
});

describe('a component declared inside another declaration', () => {
  let directory: string;
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'families-'));
  });
  afterEach(() => rmSync(directory, { recursive: true }));

  /** The `name-off-root` and `arrow-component` findings in `source` as the file `trip-card.tsx`. */
  function found(source: string): string[] {
    const file = join(directory, 'trip-card.tsx');
    writeFileSync(file, source);
    return familyFindings([file])
      .filter(({ rule }) => rule === 'name-off-root' || rule === 'arrow-component')
      .map(({ rule, name }) => `${rule} ${name}`);
  }

  it('is found in the body of a function', () => {
    expect(found('function trip() { function Fare() { return <b />; } return Fare; }')).toEqual(['name-off-root Fare']);
  });

  it('is found as the function a function returns', () => {
    expect(found('function trip() { return function Fare() { return <b />; }; }')).toEqual(['name-off-root Fare']);
  });

  it('is found as an arrow in a function', () => {
    expect(found('function trip() { const Fare = () => <b />; return Fare; }')).toEqual([
      'arrow-component Fare',
      'name-off-root Fare',
    ]);
  });

  it('is found in an object, as a function, an arrow or a method', () => {
    expect(
      found('const parts = { Text: function Fare() { return <b />; }, Seat: () => <b />, Gate() { return <b />; } };'),
    ).toEqual(['arrow-component Seat', 'name-off-root Fare', 'name-off-root Seat', 'name-off-root Gate']);
  });

  it('is one component where a wrapper takes a function of its own name', () => {
    expect(found('const Fare = memo(function Fare() { return <b />; });')).toEqual([
      'arrow-component Fare',
      'name-off-root Fare',
    ]);
  });
});
