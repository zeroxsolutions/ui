import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import type { EditorFeature } from '@zeroxsolutions/editor-core/document/core/index';
import * as features from '@/components/editor/web/editor/document/features/index';
import { section } from '@/components/editor/web/editor/document/features/section/index';
import { EDITOR_BLOCK_MENU_ICONS } from './editor-block-menu-icons';

// The emoji package reads `import.meta.url` as it loads, which Jest's CommonJS has no value for; no block menu item
// reads it.
jest.mock('@zeroxsolutions/fluent-emoji', () => ({}));

/** Every feature the web's barrel builds from its default options alone, and the section, which the barrel leaves out. */
const everyFeature = (): EditorFeature[] =>
  [...Object.values(features), section]
    .filter((build) => build.length === 0)
    .flatMap((build) => (build as () => EditorFeature | EditorFeature[])());

describe('EDITOR_BLOCK_MENU_ICONS', () => {
  it("draws an icon of its own for every block menu item the web's features draw with one", () => {
    const ids = collectUiContributions(everyFeature())
      .blockMenu.filter((item) => item.icon !== undefined)
      .map(({ id }) => id);

    expect(ids).toEqual(expect.arrayContaining(['duplicate', 'move-up', 'move-down', 'delete']));
    expect(ids.filter((id) => !Object.hasOwn(EDITOR_BLOCK_MENU_ICONS, id))).toEqual([]);
  });
});
