import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { familyFindings } from './component-families';

const ROOT = resolve(import.meta.dirname, '../..');
const BASE = join(ROOT, 'registry/bases/base-ui');

const APPS = ['registry-ui', 'registry-editor-docs-zone', 'registry-native-ui-docs-zone'].map((app) =>
  resolve(ROOT, '../../apps', app, 'src'),
);

/**
 * The folders of composed items, demos and the docs sites, the packages their pages come from included, whose files
 * are each one family.
 */
const FAMILIES = [
  ...['components', 'editor', 'examples', 'hooks'].map((folder) => join(BASE, folder)),
  join(ROOT, 'src/site'),
  ...['ui-docs-web', 'editor-docs-web', 'native-ui-docs-web'].map((name) => resolve(ROOT, '..', name, 'src')),
  ...APPS,
];

/** Next.js route files, whose names the framework fixes. */
const ROUTES = new Set(['layout.tsx', 'not-found.tsx', 'page.tsx', 'route.tsx']);

/** The vendored design system, the generated icons and the apps' spec setup, which no family rule decides. */
const SKIPPED = [join(BASE, 'ui'), join(BASE, 'icons/lucide'), ...APPS.map((app) => join(app, 'test'))];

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
  'no-data-slot registry/bases/base-ui/editor/document/ui/editor-tooltip.tsx EditorTooltip':
    'draws no element of its own, as the Tooltip it wraps draws none',
  'no-data-slot registry/bases/base-ui/editor/document/ui/editor-tooltip.tsx EditorTooltipProvider':
    'draws no element of its own, only the delay its children read',
  'no-data-slot registry/bases/base-ui/editor/native/chrome-host.tsx ChromeHostProvider':
    'draws no element of its own, only the context its node views read the host from',
  'no-data-slot registry/bases/base-ui/editor/composer/triggers/trigger-layer.tsx TriggerLayer':
    'draws no element of its own; each menu it mounts opens over the page with its own data-slot',
  'no-data-slot registry/bases/base-ui/editor/shared/theme/editor-theme-provider.tsx EditorThemeProvider':
    'draws no element of its own, only the context its children read the theme from',
  'slot-off-root registry/bases/base-ui/editor/document/blocks/block-layout-frame.tsx BlockLayoutFrame block-layout':
    "the layout every block carries, which the document's stylesheet and its resize handles select by this name",
  'slot-off-root registry/bases/base-ui/editor/document/layout/resize-handles.tsx ResizeHandles resize-handle':
    "one handle on a block's side, which the document's stylesheet shows inside a block-layout by this name",
  'slot-off-root registry/bases/base-ui/editor/document/features/table/table-block.tsx TableBlock table':
    "the table block, which the editor-table docs give hosts as the selector for a table's width",
  'slot-off-root registry/bases/base-ui/editor/profiles/email/nodes/email-html-view.tsx EmailHtmlView email-html':
    "the email block's node name, by which the email kit names and finds a block of each kind",
  // Sites.
  'no-data-slot ../../apps/registry-ui/src/providers/app-providers.tsx AppProviders':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../../apps/registry-ui/src/providers/icon-examples-provider.tsx IconExamplesProvider':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../../apps/registry-ui/src/providers/platform-nav-provider.tsx PlatformNavProvider':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/providers/app-providers.tsx AppProviders':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/providers/editor-nav-provider.tsx EditorNavProvider':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../../apps/registry-native-ui-docs-zone/src/providers/app-providers.tsx AppProviders':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../../apps/registry-native-ui-docs-zone/src/providers/native-nav-provider.tsx NativeNavProvider':
    'draws no element of its own, only the context its children read',
  'no-data-slot src/site/components/data-display/registry-example.tsx RegistryExamplesProvider':
    'draws no element of its own, only the context its children read',
  'no-data-slot src/site/providers/site-nav-provider.tsx SiteNavProvider':
    'draws no element of its own, only the context its children read',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/components-json.tsx ComponentsJson':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/components-json.tsx ComponentsJsonFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-add-command.tsx NativeAddCommand':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-add-command.tsx NativeAddCommandFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-preview-frame.tsx NativePreviewFrame':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-preview-frame.tsx NativePreviewFrameFromPage':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-preview-platform.tsx NativePreviewPlatform':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-preview-qr-code.tsx NativePreviewQrCode':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-preview-qr-code.tsx NativePreviewQrCodeFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-registry-entry.tsx NativeRegistryEntry':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/data-display/native-registry-entry.tsx NativeRegistryEntryFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/general/native-copy-page.tsx NativeCopyPage':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../native-ui-docs-web/src/components/general/native-copy-page.tsx NativeCopyPageFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../ui-docs-web/src/components/data-display/web-components-json.tsx WebComponentsJson':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../ui-docs-web/src/components/data-display/web-components-json.tsx WebComponentsJsonFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../ui-docs-web/src/components/data-display/web-init-command.tsx WebInitCommand':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../ui-docs-web/src/components/data-display/web-init-command.tsx WebInitCommandFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot src/site/components/data-display/block-frame.tsx BlockFrame':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot src/site/components/data-display/block-frame.tsx BlockFrameInStyle':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot src/site/components/data-display/styled-source.tsx StyledSource':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePicker':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot src/site/components/navigation/style-picker.tsx StylePickerFromUrl':
    'draws no element of its own; it reads the choice the component it draws shows, whose data-slot names it',
  'no-data-slot ../../apps/registry-native-ui-docs-zone/src/mdx-components.tsx MdxComponentsEngineTabs':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-native-ui-docs-zone/src/mdx-components.tsx MdxComponentsAddCommand':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-native-ui-docs-zone/src/mdx-components.tsx MdxComponentsJson':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-native-ui-docs-zone/src/mdx-components.tsx MdxComponentsPreview':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/mdx-components.tsx MdxComponentsJson':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/providers/next-host.tsx NextHostLink':
    'draws the anchor of the part it stands in for, whose data-slot arrives in its props',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/providers/next-host.tsx NextHostLink':
    'draws the anchor of the part it stands in for, whose data-slot arrives in its props',
  'no-data-slot src/site/components/data-display/registry-example.tsx RegistryExample':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../ui-docs-web/src/pages/docs-layout-page.tsx DocsLayoutPage':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../native-ui-docs-web/src/pages/native-components-layout-page.tsx NativeComponentsLayoutPage':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../native-ui-docs-web/src/pages/native-docs-layout-page.tsx NativeDocsLayoutPage':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/mdx-components.tsx MdxComponentsPlatformTabs':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/mdx-components.tsx MdxComponentsEngineTabs':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/mdx-components.tsx MdxComponentsNativeAddCommand':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/mdx-components.tsx MdxComponentsComponentsJson':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-ui/src/mdx-components.tsx MdxComponentsNativeDemoSource':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/mdx-components.tsx MdxComponentsPlatformTabs':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/mdx-components.tsx MdxComponentsEngineTabs':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/mdx-components.tsx MdxComponentsNativeAddCommand':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/mdx-components.tsx MdxComponentsComponentsJson':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot ../../apps/registry-editor-docs-zone/src/mdx-components.tsx MdxComponentsNativeDemoSource':
    'draws no element of its own; the component it hands its props to has its own data-slot',
  'no-data-slot src/site/components/navigation/choice-tabs.tsx ChoiceTabs':
    'draws the tabs under the data-slot of the family that renders it, PlatformTabs or EngineTabs',
  'no-data-slot src/site/components/navigation/platform-choice-from-url.tsx PlatformChoiceFromUrl':
    'draws no element of its own, only the choice the tab sets and installs on the page read',
  'no-data-slot src/site/components/general/page-style.tsx PageStyle':
    'draws the script that sets the style on <html>, and no element of the page',
};

describe('the component families', () => {
  const found = FAMILIES.flatMap(sources)
    .flatMap((file) => familyFindings([file]))
    .map(({ rule, file, name }) => `${rule} ${relative(ROOT, file)} ${name}`);

  it('finds no component off the house rules beyond the kept ones', () => {
    expect(found.filter((entry) => !(entry in KEPT))).toEqual([]);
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

describe("a part's data-slot", () => {
  let directory: string;
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'families-'));
  });
  afterEach(() => rmSync(directory, { recursive: true }));

  /** The `slot-off-root` findings in `source` as the file `trip-card.tsx`. */
  function found(source: string): string[] {
    const file = join(directory, 'trip-card.tsx');
    writeFileSync(file, source);
    return familyFindings([file])
      .filter(({ rule }) => rule === 'slot-off-root')
      .map(({ name }) => name);
  }

  it('is found where it names neither the root nor a part of it', () => {
    expect(
      found(
        'function TripCard() { return <div data-slot="trip-card"><b data-slot="trip-card-fare" /><i data-slot="fare" /></div>; }',
      ),
    ).toEqual(['TripCard fare']);
  });

  it("is found where it only starts with the root's letters", () => {
    expect(found('function TripCard() { return <div data-slot="trip-cardholder" />; }')).toEqual([
      'TripCard trip-cardholder',
    ]);
  });
});
