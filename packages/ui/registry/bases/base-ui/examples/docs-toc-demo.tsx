import type { ReactNode } from 'react';

import { DocsToc, type DocsTocHeading } from '@/registry/bases/base-ui/components/navigation/docs-toc';

const DOCS_TOC_DEMO_HEADINGS: DocsTocHeading[] = [
  { title: 'Create a store', url: '#docs-toc-demo-create', depth: 2 },
  { title: 'Name its region', url: '#docs-toc-demo-region', depth: 3 },
  { title: 'Write a record', url: '#docs-toc-demo-write', depth: 2 },
  { title: 'Read it back', url: '#docs-toc-demo-read', depth: 2 },
];

/** A page that scrolls in an area of its own, with its headings beside it and the one being read marked. */
function DocsTocDemo(): ReactNode {
  return (
    <div className="grid w-full max-w-xl grid-cols-[minmax(0,1fr)_auto]">
      <div tabIndex={0} role="region" aria-label="Page" className="flex h-52 flex-col gap-6 overflow-y-auto">
        {DOCS_TOC_DEMO_HEADINGS.map((heading) => (
          <section key={heading.url} className="flex h-40 shrink-0 flex-col gap-2">
            <h2 id={heading.url.slice(1)} className="font-medium">
              {heading.title}
            </h2>
            <p className="text-muted-foreground text-sm">A few lines of the guide under this heading.</p>
          </section>
        ))}
      </div>
      <DocsToc items={DOCS_TOC_DEMO_HEADINGS} />
    </div>
  );
}

export { DocsTocDemo };
