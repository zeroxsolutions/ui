import {
  Children,
  createContext,
  isValidElement,
  memo,
  useContext,
  useId,
  type ComponentProps,
  type ReactNode,
} from 'react';
import Markdown, { type Components, type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import {
  CodeCard,
  CodeCardActions,
  CodeCardCode,
  CodeCardContent,
  CodeCardCopy,
  CodeCardLanguage,
} from '@/registry/bases/base-ui/components/data-display/code-card';
import {
  CollapsibleCardActions,
  CollapsibleCardHeader,
  CollapsibleCardTitle,
  CollapsibleCardTrigger,
} from '@/registry/bases/base-ui/components/general/collapsible-card';
import { isPlainLanguage } from '@/registry/bases/base-ui/lib/code-language';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { Checkbox } from '@/registry/bases/base-ui/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/registry/bases/base-ui/ui/table';

/** Fenced code, told from inline code by a language class or a line break, since react-markdown marks neither. */
function isBlockCode(className: string | undefined, text: string): boolean {
  return /language-\w+/.test(className ?? '') || text.includes('\n');
}

/** Inline code: a muted chip in the text's own size. */
function MarkdownViewInlineCode({ className, ...props }: ComponentProps<'code'>): ReactNode {
  return (
    <code
      data-slot="markdown-view-inline-code"
      className={cn('cn-markdown-view-inline-code bg-muted px-1.5 py-0.5 font-mono', className)}
      {...props}
    />
  );
}

/** A GFM table as the upstream `Table`, whose own container scrolls it sideways when it is wider than the view. */
function MarkdownViewTable({ node: _node, ...props }: ComponentProps<'table'> & ExtraProps): ReactNode {
  return (
    <div data-slot="markdown-view-table" className="my-3">
      <Table {...props} />
    </div>
  );
}

/** The id `MarkdownViewTaskItem` names itself with, for its checkbox to read a name off. */
const MarkdownViewTaskItemContext = createContext<string | undefined>(undefined);

/** Whether a child is a nested list, GFM's own markup for a task item's sub-items. */
function isNestedList(child: ReactNode): boolean {
  return isValidElement(child) && (child.type === 'ul' || child.type === 'ol');
}

/**
 * A GFM task item: its read-only checkbox and its text on one row, with no bullet before them; the row
 * pulls back by the list's own `pl-6`, so the checkbox sits where a bullet would and the text lines up
 * with a plain bullet's beside it, as GitHub draws a task list. A nested list (a sub-task's own `ul`)
 * drops below that row instead of beside the text, since GFM hands this `li` the nested list as one
 * more child alongside the checkbox and the text. Its own id is
 * the checkbox's `aria-labelledby` target, since GFM's markup gives the checkbox no label element of
 * its own to read a name from, and Base UI's `Checkbox` is a styled `span`, not an `<input>`, so
 * wrapping it in a `<label>` would name the hidden native input it renders beside itself, not the span.
 */
function MarkdownViewTaskItem({ className, children, ...props }: ComponentProps<'li'>): ReactNode {
  const id = useId();
  const items = Children.toArray(children);
  const nestedLists = items.filter(isNestedList);
  const row = items.filter((item) => !isNestedList(item));
  return (
    <MarkdownViewTaskItemContext.Provider value={id}>
      <li id={id} data-slot="markdown-view-task-item" className={cn('list-none', className)} {...props}>
        <div data-slot="markdown-view-task-item-row" className="-ms-6 flex items-start gap-2">
          {row}
        </div>
        {nestedLists}
      </li>
    </MarkdownViewTaskItemContext.Provider>
  );
}

/**
 * GFM's task marker, as nova's Checkbox: read-only, so the reader sees the state and cannot change it,
 * and named by the enclosing MarkdownViewTaskItem's own id (see its docblock for why). Any other
 * `input` GFM emits renders as it came.
 */
function MarkdownViewTaskCheckbox({
  node: _node,
  type,
  checked,
  disabled: _disabled,
  ...props
}: ComponentProps<'input'> & ExtraProps): ReactNode {
  const labelledBy = useContext(MarkdownViewTaskItemContext);
  return type === 'checkbox' ? (
    <Checkbox
      data-slot="markdown-view-task-checkbox"
      checked={checked === true}
      readOnly
      aria-labelledby={labelledBy}
      className="mt-1"
    />
  ) : (
    <input data-slot="markdown-view-task-checkbox" type={type} {...props} />
  );
}

/**
 * The renderers: tables as upstream's `Table` parts, GFM task items as a read-only `Checkbox`, and
 * fenced code as a `CodeCard`, headed with its language when the fence names one; inline code stays
 * a chip, and an image takes the style's radius. `pre` is unwrapped, because the `code` renderer
 * draws the whole block, and a `CodeCard` root is a `<div>`, which must not nest in a `<pre>`.
 */
const markdownViewComponents: Components = {
  pre: ({ children }) => <>{children}</>,
  table: MarkdownViewTable,
  thead: ({ node: _node, ...props }) => <TableHeader {...props} />,
  tbody: ({ node: _node, ...props }) => <TableBody {...props} />,
  tr: ({ node: _node, ...props }) => <TableRow {...props} />,
  th: ({ node: _node, ...props }) => <TableHead {...props} />,
  td: ({ node: _node, ...props }) => <TableCell {...props} />,
  li: ({ node: _node, className, ...props }) =>
    className?.includes('task-list-item') ? (
      <MarkdownViewTaskItem className={className} {...props} />
    ) : (
      <li className={className} {...props} />
    ),
  input: MarkdownViewTaskCheckbox,
  img: ({ node: _node, className, alt, ...props }) => (
    <img
      data-slot="markdown-view-image"
      alt={alt ?? ''}
      className={cn('cn-markdown-view-image max-w-full', className)}
      {...props}
    />
  ),
  code: ({ node: _node, className, children, ...props }) => {
    const text = String(children ?? '');
    if (!isBlockCode(className, text)) {
      return (
        <MarkdownViewInlineCode className={className} {...props}>
          {children}
        </MarkdownViewInlineCode>
      );
    }
    const language = /language-(\w+)/.exec(className ?? '')?.[1];
    return (
      <CodeCard code={text.replace(/\n$/, '')} language={language ?? 'text'} className="my-3">
        {isPlainLanguage(language) ? (
          <CodeCardActions>
            <CodeCardCopy variant="secondary" />
          </CodeCardActions>
        ) : (
          <CollapsibleCardHeader>
            <CollapsibleCardTitle>
              <CodeCardLanguage />
            </CollapsibleCardTitle>
            <CollapsibleCardActions>
              <CodeCardCopy />
              <CollapsibleCardTrigger />
            </CollapsibleCardActions>
          </CollapsibleCardHeader>
        )}
        <CodeCardContent>
          <CodeCardCode />
        </CodeCardContent>
      </CodeCard>
    );
  },
};

interface MarkdownViewProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Markdown source to render (GitHub-Flavored Markdown). */
  children: string;
}

/**
 * Renders a Markdown string (GFM: tables, task lists, strikethrough, autolinks)
 * styled to the design tokens, with tables as the upstream `Table` and fenced code
 * as a `CodeCard` (highlighting, copy, collapse). Raw embedded HTML is not
 * rendered, so untrusted content is safe. A wide table or a long code line
 * scrolls sideways inside its own block.
 */
function MarkdownView({ children, className, ...props }: MarkdownViewProps): ReactNode {
  return (
    <div
      data-slot="markdown-view"
      className={cn(
        'text-foreground text-sm leading-relaxed',
        '[&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1:not(:first-child)]:mt-6',
        '[&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2:not(:first-child)]:mt-6',
        '[&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3:not(:first-child)]:mt-5',
        '[&_h4]:mb-1 [&_h4]:font-semibold [&_h4:not(:first-child)]:mt-4',
        '[&_p]:my-3',
        '[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4',
        '[&_strong]:font-semibold',
        '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6',
        '[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6',
        '[&_li]:my-1',
        '[&_blockquote]:border-border [&_blockquote]:text-muted-foreground [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:italic',
        '[&_hr]:border-border [&_hr]:my-6',
        className,
      )}
      {...props}
    >
      <Markdown remarkPlugins={[remarkGfm]} components={markdownViewComponents}>
        {children}
      </Markdown>
    </div>
  );
}

// A streaming chat list re-renders every message on each chunk; memo keeps a
// settled message from re-parsing. Its props are a string and plain
// div attributes, so the shallow comparison holds.
const MemoizedMarkdownView = memo(MarkdownView);

export { MemoizedMarkdownView as MarkdownView };
export type { MarkdownViewProps };
