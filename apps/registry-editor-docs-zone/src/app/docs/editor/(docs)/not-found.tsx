import type { ReactNode } from 'react';

import { SectionNotFound, SectionNotFoundPage } from '@zeroxsolutions/ui/site/components/feedback/section-not-found';

import { docsSectionPages } from '@/lib/source';

/** What an editor docs path the content lacks answers, with its 404: the editor pages. */
export default function EditorDocsNotFound(): ReactNode {
  return (
    <SectionNotFound section="Editor">
      {docsSectionPages().map((page) => (
        <SectionNotFoundPage key={page.url} href={page.url}>
          {page.title}
        </SectionNotFoundPage>
      ))}
    </SectionNotFound>
  );
}
