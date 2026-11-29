import { isValidElement, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../../registry/bases/base-ui/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '../../../../registry/bases/base-ui/ui/alert';
import { ScrollArea, ScrollBar } from '../../../../registry/bases/base-ui/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../registry/bases/base-ui/ui/tabs';
import { nodeText } from '../../lib/node-text';

import {
  SourceCodeCard,
  SourceCodeCardActions,
  SourceCodeCardCode,
  SourceCodeCardContent,
  SourceCodeCardCopy,
  SourceCodeCardFile,
  SourceCodeCardHeader,
  SourceCodeCardLanguage,
  SourceCodeCardTitle,
} from './source-code-card';

/** A heading's text as a link to itself; the id comes from the MDX compiler, which slugs every heading. */
function MdxComponentsAnchor({ id, children }: { id?: string; children: ReactNode }): ReactNode {
  if (!id) return children;

  return (
    <a data-slot="mdx-components-anchor" className="group no-underline" href={`#${id}`}>
      <span className="underline-offset-4 group-hover:underline">{children}</span>
      <span aria-hidden="true" className="text-muted-foreground ml-2 opacity-0 group-hover:opacity-100">
        #
      </span>
    </a>
  );
}

function MdxComponentsH2({ children, id, ...props }: ComponentProps<'h2'>): ReactNode {
  return (
    <h2
      data-slot="mdx-components-h2"
      id={id}
      className="mt-10 scroll-m-24 text-xl font-semibold tracking-tight first:mt-0"
      {...props}
    >
      <MdxComponentsAnchor id={id}>{children}</MdxComponentsAnchor>
    </h2>
  );
}

function MdxComponentsH3({ children, id, ...props }: ComponentProps<'h3'>): ReactNode {
  return (
    <h3
      data-slot="mdx-components-h3"
      id={id}
      className="mt-8 scroll-m-24 text-lg font-semibold tracking-tight"
      {...props}
    >
      <MdxComponentsAnchor id={id}>{children}</MdxComponentsAnchor>
    </h3>
  );
}

function MdxComponentsH4({ children, id, ...props }: ComponentProps<'h4'>): ReactNode {
  return (
    <h4 data-slot="mdx-components-h4" id={id} className="mt-6 scroll-m-24 font-semibold tracking-tight" {...props}>
      <MdxComponentsAnchor id={id}>{children}</MdxComponentsAnchor>
    </h4>
  );
}

/**
 * A paragraph. One MDX puts inside a component, such as the Callout's description, is its only child
 * there and takes no margin, so the component's own spacing holds.
 */
function MdxComponentsParagraph(props: ComponentProps<'p'>): ReactNode {
  return <p data-slot="mdx-components-paragraph" className="not-first:mt-4" {...props} />;
}

function MdxComponentsLink(props: ComponentProps<'a'>): ReactNode {
  return <a data-slot="mdx-components-link" className="font-medium underline underline-offset-4" {...props} />;
}

function MdxComponentsList(props: ComponentProps<'ul'>): ReactNode {
  return <ul data-slot="mdx-components-list" className="mt-4 ml-6 list-disc" {...props} />;
}

function MdxComponentsOrderedList(props: ComponentProps<'ol'>): ReactNode {
  return <ol data-slot="mdx-components-ordered-list" className="mt-4 ml-6 list-decimal" {...props} />;
}

function MdxComponentsItem(props: ComponentProps<'li'>): ReactNode {
  return <li data-slot="mdx-components-item" className="mt-2" {...props} />;
}

function MdxComponentsQuote(props: ComponentProps<'blockquote'>): ReactNode {
  return (
    <blockquote data-slot="mdx-components-quote" className="text-muted-foreground mt-4 border-l-2 pl-4" {...props} />
  );
}

function MdxComponentsRule(props: ComponentProps<'hr'>): ReactNode {
  return <hr data-slot="mdx-components-rule" className="my-8" {...props} />;
}

/** Inline code. A fence's code element never reaches this: `MdxComponentsFence` reads it without rendering it. */
function MdxComponentsCode(props: ComponentProps<'code'>): ReactNode {
  return (
    <code
      data-slot="mdx-components-code"
      className="cn-docs-inline-code bg-muted px-1 py-0.5 font-mono text-sm"
      {...props}
    />
  );
}

/** A table, which scrolls sideways inside the column where it is wider, rather than widening the page. */
function MdxComponentsTable(props: ComponentProps<'table'>): ReactNode {
  return (
    <ScrollArea data-slot="mdx-components-table" className="mt-6">
      <table className="w-full text-sm" {...props} />
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

function MdxComponentsHeaderCell(props: ComponentProps<'th'>): ReactNode {
  return (
    <th
      data-slot="mdx-components-header-cell"
      className="border-b py-2 pr-4 text-left font-medium whitespace-nowrap"
      {...props}
    />
  );
}

function MdxComponentsCell(props: ComponentProps<'td'>): ReactNode {
  return <td data-slot="mdx-components-cell" className="border-b py-2 pr-4 align-top" {...props} />;
}

/** A fence, painted with the lines `rehypeDocsCode` tokenized as the page compiled, under its language and its title. */
function MdxComponentsFence({ children, title, lines }: ComponentProps<'pre'> & { lines?: string }): ReactNode {
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children.props : {};
  const language = /language-(\S+)/.exec(code.className ?? '')?.[1];
  const text = nodeText(code.children).replace(/\n$/, '');

  return (
    <SourceCodeCard
      data-slot="mdx-components-fence"
      code={text}
      language={language}
      lines={lines ?? 'null'}
      className="mt-6"
    >
      <SourceCodeCardHeader>
        <SourceCodeCardTitle>
          <SourceCodeCardLanguage>{language}</SourceCodeCardLanguage>
          {title ? <SourceCodeCardFile>{title}</SourceCodeCardFile> : null}
        </SourceCodeCardTitle>
        <SourceCodeCardActions>
          <SourceCodeCardCopy />
        </SourceCodeCardActions>
      </SourceCodeCardHeader>
      <SourceCodeCardContent>
        <SourceCodeCardCode />
      </SourceCodeCardContent>
    </SourceCodeCard>
  );
}

/** A step's heading, in a numbered list of steps with the blocks between them, which `MdxComponentsSteps` numbers. */
function MdxComponentsStep(props: ComponentProps<'h3'>): ReactNode {
  return <h3 data-slot="mdx-components-step" className="mt-6 font-semibold tracking-tight" {...props} />;
}

function MdxComponentsSteps(props: ComponentProps<'div'>): ReactNode {
  return <div data-slot="mdx-components-steps" className="steps" {...props} />;
}

/** An item page's install section: the command, or the steps to copy it by hand. */
function MdxComponentsCodeTabs(props: ComponentProps<typeof Tabs>): ReactNode {
  return <Tabs data-slot="mdx-components-code-tabs" defaultValue="cli" className="mt-6" {...props} />;
}

function MdxComponentsTabsList(props: ComponentProps<typeof TabsList>): ReactNode {
  return <TabsList data-slot="mdx-components-tabs-list" variant="line" {...props} />;
}

function MdxComponentsTabsContent({ className, ...props }: ComponentProps<typeof TabsContent>): ReactNode {
  return (
    <TabsContent
      data-slot="mdx-components-tabs-content"
      className={cn('animate-in fade-in-0 duration-200 ease-out motion-reduce:animate-none', className)}
      {...props}
    />
  );
}

function MdxComponentsCallout(props: ComponentProps<typeof Alert>): ReactNode {
  return <Alert data-slot="mdx-components-callout" className="mt-6 first:mt-0" {...props} />;
}

/**
 * The elements and components every docs page may use, whichever platform's: the prose, the code
 * fences, the tabs and the callouts. The prose elements carry their own classes, so they are styled
 * wherever the page puts them and a registry component in the page keeps the look its recipe gives it.
 * An app spreads this into the map it passes a page's compiled body.
 */
const mdxComponents = {
  h2: MdxComponentsH2,
  h3: MdxComponentsH3,
  h4: MdxComponentsH4,
  p: MdxComponentsParagraph,
  a: MdxComponentsLink,
  ul: MdxComponentsList,
  ol: MdxComponentsOrderedList,
  li: MdxComponentsItem,
  blockquote: MdxComponentsQuote,
  hr: MdxComponentsRule,
  code: MdxComponentsCode,
  table: MdxComponentsTable,
  th: MdxComponentsHeaderCell,
  td: MdxComponentsCell,
  pre: MdxComponentsFence,
  Step: MdxComponentsStep,
  Steps: MdxComponentsSteps,
  CodeTabs: MdxComponentsCodeTabs,
  Tabs,
  TabsList: MdxComponentsTabsList,
  TabsTrigger,
  TabsContent: MdxComponentsTabsContent,
  Callout: MdxComponentsCallout,
  AlertTitle,
  AlertDescription,
};

export { mdxComponents, MdxComponentsLink };
