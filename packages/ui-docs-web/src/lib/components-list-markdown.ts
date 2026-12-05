import { roleListMarkdown } from '@zeroxsolutions/ui/site/lib/role-groups';

import { componentsListItems } from './components-list-items';
import { nativeOnlyListItems } from './native-only-items';

/** The line a page's Markdown keeps of the components list, which fumadocs leaves as JSX. */
const COMPONENTS_LIST = /^<ComponentsList \/>$/m;

/** A page's Markdown with the components list written out, its links those `writtenDocsPage` answers. */
export function withComponentsList(markdown: string, writtenDocsPage: (href: string) => string | undefined): string {
  return markdown.replace(COMPONENTS_LIST, () =>
    roleListMarkdown([...componentsListItems(writtenDocsPage), ...nativeOnlyListItems(writtenDocsPage)]).trimEnd(),
  );
}
