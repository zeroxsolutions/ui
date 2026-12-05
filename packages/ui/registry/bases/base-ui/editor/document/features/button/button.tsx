import { useId, type ReactNode } from 'react';
import { z } from 'zod';
import { MousePointerClickIcon } from '@/registry/bases/base-ui/icons/lucide/mouse-pointer-click-icon';
import { Button, buttonVariants } from '@/registry/bases/base-ui/ui/button';
import { Field, FieldLabel } from '@/registry/bases/base-ui/ui/field';
import { Input } from '@/registry/bases/base-ui/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/base-ui/ui/popover';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import {
  defineFeature,
  type EditorFeature,
  type IEditor,
  type NodeCodec,
  type NodeViewProps,
} from '@zeroxsolutions/editor-core/document/core/index';
import { buttonNodeSpec } from '@zeroxsolutions/editor-core/profiles/index';
import { SPACES } from '@zeroxsolutions/editor-core/template/layout/index';
import type { ReactNodeCodec } from '../../../react-types';
import { layoutProps } from '../../layout/layout-props';
import { blockClasses, justifyClass, type BlockStyle } from './block-style';
import { useChromeHost } from '../../../native/chrome-host';
import { requestHostAddress } from '../../../native/host-addresses';

interface ButtonAttrs extends BlockStyle {
  label?: string | null;
  href?: string | null;
  width?: 'inline' | 'full' | null;
}

/** What a host's own label field is handed: the label, where to send an edit, and whether it may change. */
interface ButtonLabelFieldProps {
  value: string;
  onValueChange(value: string): void;
  readOnly: boolean;
  editor: IEditor;
}

interface ButtonOptions {
  /** The label's field inside the button; a plain text field when absent. The email editor's holds variables. */
  labelField?: (props: ButtonLabelFieldProps) => ReactNode;
  /** Whether the view offers a field for the link. Default true; the email editor sets a link in its own popover. */
  linkField?: boolean;
}

/** An address a reader's browser opens as a page or a mail; anything else, a script's included, links nowhere. */
const OPENED = /^(?:https?:|mailto:)/i;

function openedHref(href: string | null | undefined): string | null {
  const trimmed = (href ?? '').trim();
  return OPENED.test(trimmed) ? trimmed : null;
}

const escapedHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The label as Markdown text on one line: each character Markdown reads as syntax, an autolink's or raw HTML's
 * `<` among them, is escaped, and a line break, which could open a block, is a space.
 */
const escapedMarkdown = (value: string): string =>
  value.replace(/\s+/g, ' ').replace(/[\\`*_{}[\]()#+\-.!<>|~&]/g, (character) => `\\${character}`);

/** The stored label as text; a stored value of another kind draws as no label. */
const labelOf = (attrs: ButtonAttrs): string => (typeof attrs.label === 'string' ? attrs.label : '');

const ALIGNS = ['start', 'left', 'center', 'end', 'right'] as const;
const WIDTHS = ['inline', 'full'] as const;

function oneOf<const T extends string>(values: readonly T[], value: string | null): T | undefined {
  return values.find((candidate) => candidate === value);
}

/** The frame the view and the Viewer share: the block's row, and the button drawn in the design system's look. */
function ButtonFrame({ attrs, children }: { attrs: ButtonAttrs; children: ReactNode }) {
  return (
    <div
      data-slot="button-frame"
      data-width={attrs.width ?? 'inline'}
      {...layoutProps({ spaceAfter: attrs.spaceAfter })}
      className={cn('flex flex-wrap items-center gap-2', justifyClass(attrs.align), blockClasses(attrs))}
    >
      {children}
    </div>
  );
}

interface ButtonLinkPopoverProps {
  href: string;
  onHrefChange(href: string): void;
  /** The editor and the block's position, which a native host that draws the chrome edits the link at. */
  editor: IEditor | null;
  getPos(): number | undefined;
}

function ButtonLinkPopover({ href, onHrefChange, editor, getPos }: ButtonLinkPopoverProps): ReactNode {
  const id = useId();
  const host = useChromeHost();
  if (host.chrome === 'host') {
    // A host edits the link in its own address panel, so the button asks it to and the popover is not drawn.
    return (
      <span data-slot="button-link-popover">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(event) => {
            if (!editor) return;
            requestHostAddress(host, event.currentTarget, {
              editor,
              slot: 'href',
              value: href,
              position: () => {
                try {
                  return getPos();
                } catch {
                  return undefined;
                }
              },
              problems: () => [],
              apply: onHrefChange,
              disabledReason: null,
            });
          }}
        >
          Link
        </Button>
      </span>
    );
  }
  return (
    // Stopping the pointer keeps opening the popover from moving the editor's selection mid-edit.
    <span
      data-slot="button-link-popover"
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <Popover>
        <PopoverTrigger
          render={
            <Button type="button" variant="outline" size="sm">
              Link
            </Button>
          }
        />
        <PopoverContent align="start" className="w-72">
          <Field>
            <FieldLabel htmlFor={id}>Link</FieldLabel>
            <Input
              id={id}
              type="url"
              placeholder="https://"
              defaultValue={href}
              onBlur={(event) => onHrefChange(event.target.value.trim())}
            />
          </Field>
        </PopoverContent>
      </Popover>
    </span>
  );
}

function buttonBlock(options: ButtonOptions) {
  return function ButtonBlock({ attrs, updateAttrs, editable, editor, getPos }: NodeViewProps<ButtonAttrs>) {
    const labelId = useId();
    const label = labelOf(attrs);
    const onValueChange = (value: string) => updateAttrs({ label: value });
    return (
      <ButtonFrame attrs={attrs}>
        <div
          data-slot="button-label"
          contentEditable={false}
          className={cn(buttonVariants({ variant: 'default' }), attrs.width === 'full' && 'w-full')}
        >
          {options.labelField ? (
            options.labelField({ value: label, onValueChange, readOnly: !editable, editor })
          ) : (
            <>
              <label htmlFor={labelId} className="sr-only">
                Button label
              </label>
              <input
                id={labelId}
                placeholder="Button label"
                value={label}
                readOnly={!editable}
                onChange={(event) => onValueChange(event.target.value)}
                className="field-sizing-content min-w-16 bg-transparent text-center outline-none placeholder:text-current/60"
              />
            </>
          )}
        </div>
        {editable && options.linkField !== false && (
          <ButtonLinkPopover
            href={attrs.href ?? ''}
            onHrefChange={(href) => updateAttrs({ href })}
            editor={editor ?? null}
            getPos={getPos}
          />
        )}
      </ButtonFrame>
    );
  };
}

const buttonCodec: ReactNodeCodec<ButtonAttrs> = {
  node: 'button',
  toHTML: (node) => {
    const attrs = node.attrs ?? {};
    const data = (['align', 'width'] as const)
      .filter((name) => attrs[name])
      .map((name) => ` data-${name}="${escapedHtml(String(attrs[name]))}"`)
      .join('');
    const space = attrs.spaceAfter ? ` data-space-after="${escapedHtml(attrs.spaceAfter)}"` : '';
    const href = openedHref(attrs.href);
    const link = href === null ? '<a>' : `<a href="${escapedHtml(href)}">`;
    return `<div data-button${data}${space}>${link}${escapedHtml(labelOf(attrs))}</a></div>`;
  },
  toMarkdown: (node) => {
    const label = escapedMarkdown(labelOf(node.attrs ?? {}));
    const href = openedHref(node.attrs?.href);
    if (href === null) return label;
    // A space, a bracket, a parenthesis or a backslash would end the destination early, or escape its end.
    const destination = href.replace(
      /[\s()<>\\]/g,
      (character) => `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`,
    );
    return `[${label}](${destination})`;
  },
  toReact: (node) => {
    const attrs = node.attrs ?? {};
    const href = openedHref(attrs.href);
    const look = cn(buttonVariants({ variant: 'default' }), attrs.width === 'full' && 'w-full');
    return (
      <ButtonFrame attrs={attrs}>
        {href === null ? (
          <span data-slot="button-label" className={look}>
            {labelOf(attrs)}
          </span>
        ) : (
          <a href={href} data-slot="button-label" className={look}>
            {labelOf(attrs)}
          </a>
        )}
      </ButtonFrame>
    );
  },
  fromHTML: (element) => {
    if (!element.hasAttribute('data-button')) return null;
    const link = element.querySelector('a');
    const attrs = {
      label: (link ?? element).textContent ?? '',
      href: openedHref(link?.getAttribute('href')) ?? undefined,
      align: oneOf(ALIGNS, element.getAttribute('data-align')),
      width: oneOf(WIDTHS, element.getAttribute('data-width')),
      spaceAfter: oneOf(SPACES, element.getAttribute('data-space-after')),
    };
    return {
      type: 'button',
      attrs: Object.fromEntries(Object.entries(attrs).filter(([, value]) => value !== undefined)),
    };
  },
  // A `[label](href)` line reads back as a paragraph's link; HTML is the button's two-way path.
  fromMarkdown: () => null,
};

/**
 * A link drawn as a button: its label edited in place, its link in a popover. HTML keeps it whole; Markdown
 * writes it as a link on its own line, which reads back as a paragraph. A link a browser would not open as a
 * page or a mail, `javascript:` among them, is never written into HTML, Markdown or the Viewer.
 */
function button(options: ButtonOptions = {}): EditorFeature {
  return defineFeature({
    id: 'button',
    nodes: [{ ...buttonNodeSpec, render: buttonBlock(options) }],
    codecs: [buttonCodec as NodeCodec],
    commands: {
      insertButton: {
        args: z.object({ label: z.string().optional(), href: z.string().optional() }).optional(),
        run: (editor, args) =>
          editor.run('insertContent', {
            content: {
              type: 'button',
              ...(args?.label === undefined && args?.href === undefined
                ? {}
                : { attrs: { label: args.label ?? '', href: args.href ?? '' } }),
            },
          }),
      },
    },
    slash: [
      {
        id: 'button',
        icon: MousePointerClickIcon,
        title: 'Button',
        description: 'A link drawn as a button',
        group: 'Blocks',
        keywords: ['button', 'cta', 'link'],
        command: 'insertButton',
      },
    ],
  });
}

export { button };
export type { ButtonLabelFieldProps, ButtonOptions };
