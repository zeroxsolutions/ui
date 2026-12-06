import { collectUiContributions } from '@zeroxsolutions/editor-core/document/ui/index';
import type { EditorFeature } from '@zeroxsolutions/editor-core/document/core/index';
import { emailProfile } from '@zeroxsolutions/editor-core/profiles/index';
import * as features from '@/components/editor/web/editor/document/features/index';
import { section } from '@/components/editor/web/editor/document/features/section/index';
import { emailKit, emailUi } from '@/components/editor/web/editor/profiles/email/email-kit';
import { EDITOR_SLASH_ICONS } from './editor-slash-icons';

// The emoji package reads `import.meta.url` as it loads, which Jest's CommonJS has no value for; no slash item
// reads it.
jest.mock('@zeroxsolutions/fluent-emoji', () => ({}));

/**
 * Every feature the web's barrel builds from its default options alone, and the section, which the barrel leaves
 * out. The card takes the block a host defines, whose slash item the email kit's card stands for.
 */
const everyFeature = (): EditorFeature[] =>
  [...Object.values(features), section]
    .filter((build) => build.length === 0)
    .flatMap((build) => (build as () => EditorFeature | EditorFeature[])());

describe('EDITOR_SLASH_ICONS', () => {
  it("draws an icon of its own for every slash item the web's features and the email kit offer", () => {
    const profile = emailProfile({ variables: [] });
    const ids = [
      ...collectUiContributions(everyFeature()).slash,
      ...emailUi(collectUiContributions(emailKit(profile)), profile).slash,
    ].map(({ id }) => id);

    expect(ids.length).toBeGreaterThan(30);
    expect(ids.filter((id) => !Object.hasOwn(EDITOR_SLASH_ICONS, id))).toEqual([]);
  });
});
