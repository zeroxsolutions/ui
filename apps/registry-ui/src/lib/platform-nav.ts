import { DEFAULT_COMPONENT_BASE } from '@zeroxsolutions/ui/site/constants/component-bases';
import { blocksRoute, componentsRoute, docsRoute, iconsRoute } from '@zeroxsolutions/ui-docs-web/routes';
import type { SiteNavItem } from '@zeroxsolutions/ui/site/types/site-nav-item';

import { editorDocsRoute } from '@/routes/editor-paths';

/**
 * The header's Docs, Components, Blocks, Icons and Editor, each pointing into the web tree. Editor is listed
 * last: its pages sit under Docs too, and the last item whose pattern matches is the one marked.
 */
export function webNavItems(): SiteNavItem[] {
  const base = DEFAULT_COMPONENT_BASE;
  return [
    { href: docsRoute.build(), label: 'Docs', pattern: `${docsRoute.pathname}{/*rest}` },
    { href: componentsRoute.build({ base }), label: 'Components', pattern: `${componentsRoute.pathname}{/*rest}` },
    { href: blocksRoute.build({ base }), label: 'Blocks', pattern: blocksRoute.pathname },
    { href: iconsRoute.build({ base }), label: 'Icons', pattern: iconsRoute.pathname },
    { href: editorDocsRoute.build(), label: 'Editor', pattern: `${editorDocsRoute.pathname}{/*rest}` },
  ];
}
