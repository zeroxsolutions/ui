import { render } from '@testing-library/react-native';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Registry } from 'shadcn/schema';
import { editorDemos } from './editor-demos';
import { demos, editorDemoNames } from './index';

jest.mock('./lucide-icon-modules', () =>
  jest
    .requireActual<typeof import('../registry/icons/animated-icon.testing')>('../registry/icons/animated-icon.testing')
    .lucideIconModulesModule(),
);

// A DOM component's WebView asks the dev server for its page, and Jest runs none; the content is asserted in a
// browser, over the export.
jest.mock('@/components/editor/editor-content', () => ({ __esModule: true, default: () => null }));

const REGISTRY_PATH = join(__dirname, '../../registry.json');
const registry = JSON.parse(readFileSync(REGISTRY_PATH, 'utf8')) as Registry;
/** Utils draws nothing, so it has no demo; the theme's demo draws its colours and fonts. */
const DRAWN_TYPES = new Set(['registry:theme', 'registry:ui', 'registry:component', 'registry:block']);
/** An animated icon, a file under registry/icons/, has no demo of its own, as on the web; the controls that play it show it. */
const isAnimatedIcon = (item: Registry['items'][number]): boolean =>
  item.type === 'registry:ui' && (item.files?.[0]?.path.startsWith('src/registry/icons/') ?? false);
/** The demos that draw no one item: the icon gallery draws every animated icon for the docs' Icons page. */
const GALLERY_DEMOS = ['icon-gallery-demo'];

/**
 * The demos that set up what an item's own demo does not, for native-preview-e2e to drive in a browser: items laid
 * out right to left, a questionnaire with a disabled choice and a note of several lines, and a document opened on a
 * table.
 */
const BROWSER_CASE_DEMOS = ['direction-controls-demo', 'questionnaire-review-demo', 'document-editor-table-demo'];
/** The native editors' demos, whose items the registry lists once they carry the web editor they draw. */
const UNLISTED_ITEM_DEMOS = ['document-editor-demo', 'email-editor-demo', 'sms-editor-demo'];
const drawnItems = registry.items
  .filter((item) => DRAWN_TYPES.has(item.type) && !isAnimatedIcon(item))
  .map((item) => item.name);

/** Every demo the preview draws: the list's, and the editors' it loads apart. */
const allDemos = { ...demos, ...editorDemos };

describe('demos', () => {
  it('has a <name>-demo for the theme and every ui, component and block item of the registry, the galleries, the unlisted editors, and nothing else', () => {
    expect(drawnItems.length).toBeGreaterThan(0);
    expect(Object.keys(allDemos).sort()).toEqual(
      [
        ...drawnItems.map((name) => `${name}-demo`),
        ...GALLERY_DEMOS,
        ...BROWSER_CASE_DEMOS,
        ...UNLISTED_ITEM_DEMOS,
      ].sort(),
    );
  });

  it("names the editors' demos the list leaves out", () => {
    expect([...editorDemoNames].sort()).toEqual(Object.keys(editorDemos).sort());
    expect(Object.keys(demos).filter((name) => editorDemoNames.includes(name))).toEqual([]);
  });

  it.each(drawnItems)('keeps the %s demo in its own <name>-demo.tsx', (name) => {
    expect(existsSync(join(__dirname, `${name}-demo.tsx`))).toBe(true);
  });

  it.each(Object.entries(allDemos))('renders %s without throwing', async (_name, Demo) => {
    await expect(render(<Demo />)).resolves.toBeDefined();
  });
});
