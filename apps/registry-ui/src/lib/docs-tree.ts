import registry from '@zeroxsolutions/ui/registry.json';

import { withEditorSection } from '@/lib/editor-nav';
import { source } from '@/lib/source';

import { docsPageGroups } from '@zeroxsolutions/ui/site/lib/docs-pages';

/**
 * The docs' page tree as every surface shows it: the written pages, and the editor section of links into
 * the editor zone. The sidebar, the phone menu and the search's page list read this one tree.
 */
const docsTree = withEditorSection(source.pageTree, registry.items);

/** The docs' pages in the groups the sidebar, the phone menu and the search list. */
export const docsGroups = docsPageGroups(docsTree);
