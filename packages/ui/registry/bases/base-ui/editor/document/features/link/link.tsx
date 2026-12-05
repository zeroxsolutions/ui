import { Link } from '@tiptap/extension-link';
import { Extension, facadeFor, type Editor, type EngineHandle } from '@zeroxsolutions/editor-core/document/advanced';
import { LinkIcon } from '@/registry/bases/base-ui/icons/lucide/link-icon';
import { z } from 'zod';
import {
  defineFeature,
  type BubbleItem,
  type EditorFeature,
  type IEditor,
  type MarkCodec,
} from '@zeroxsolutions/editor-core/document/core/index';
import type { ReactMarkCodec } from '../../../react-types';
import { linkHref } from './link-href';

export { linkHref };

/**
 * The link mark. Its engine schema + autolink/paste-URL behavior come from
 * Tiptap's MIT `@tiptap/extension-link` (used **internally** — the feature
 * exposes only an engine-free `EditorFeature`; `standardKit` disables its own
 * `link` so this feature owns it). This file adds the Markdown/HTML/React codec,
 * the `setLink`/`unsetLink` commands (composed from built-in `setMark`/
 * `unsetMark`), and a bubble affordance the chrome fills via its link popover.
 */
const linkArgs = z.object({ href: z.string().min(1) });

const escapeAttr = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * `href` as a Markdown link destination. Its `&` is written as a character reference, so no reader decodes
 * `&#106;` into a scheme; an address holding what ends a destination goes in angle brackets with its brackets and
 * backslashes escaped and its line breaks percent-encoded, so it cannot close the link and write markup after it.
 */
function markdownDestination(href: string): string {
  const referenced = href.replace(/&/g, '&amp;');
  if (!/[\s()<>\\]/.test(referenced)) return referenced;
  const escaped = referenced
    .replace(/[<>\\]/g, (character) => `\\${character}`)
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A');
  return `<${escaped}>`;
}

/** The address a stored link mark opens, or null for one `linkHref` refuses, which every export writes as text. */
const hrefOf = (attrs: Record<string, unknown> | undefined): string | null => linkHref(String(attrs?.href ?? ''));

const linkCodec: ReactMarkCodec = {
  mark: 'link',
  toMarkdown: (mark) => {
    const href = hrefOf(mark.attrs);
    return href === null ? { open: '', close: '' } : { open: '[', close: `](${markdownDestination(href)})` };
  },
  toHTML: (mark) => {
    const href = hrefOf(mark.attrs);
    return href === null ? { open: '', close: '' } : { open: `<a href="${escapeAttr(href)}">`, close: '</a>' };
  },
  toReact: (mark, children) => {
    const href = hrefOf(mark.attrs);
    return href === null ? (
      children
    ) : (
      <a href={href} rel="noreferrer">
        {children}
      </a>
    );
  },
  // A link the reader should not open is not read: its text stays, unmarked.
  fromMarkdown: (token) => {
    if (token.type !== 'link') return null;
    const href = linkHref(String(token.url ?? ''));
    return href === null ? null : { type: 'link', attrs: { href } };
  },
  fromHTML: (element) => {
    if (element.tagName !== 'A') return null;
    const href = linkHref(element.getAttribute('href') ?? '');
    return href === null ? null : { type: 'link', attrs: { href } };
  },
};

/** The chrome renders its own href popover, then calls `setLink`; the item just
 *  marks where the affordance lives and what active state it reflects. */
const linkBubbleItem: BubbleItem = {
  id: 'link',
  title: 'Link',
  icon: LinkIcon,
  command: 'setLink',
  activeWhen: 'link',
};

/** The live engines built with the link feature, so its commands reach the engine behind their facade. */
const linkEngines = new Set<Editor>();

/** Keeps `linkEngines` to the engines alive. */
const linkEngineRegistry = Extension.create({
  name: 'linkEngineRegistry',
  onCreate() {
    linkEngines.add(this.editor);
  },
  onDestroy() {
    linkEngines.delete(this.editor);
  },
});

/** The engine behind `editor`, or undefined for one not built with the link feature. */
function linkEngineOf(editor: IEditor): Editor | undefined {
  for (const engine of linkEngines) {
    if (facadeFor(engine as unknown as EngineHandle) === editor) return engine;
  }
  return undefined;
}

export function link(): EditorFeature {
  return defineFeature({
    id: 'link',
    markCodecs: [linkCodec as MarkCodec],
    commands: {
      // A bare caret inside a link changes or removes the whole link, as the email's link does: a mark set or
      // unset at a caret alone would only be stored for the next typed text.
      setLink: {
        args: linkArgs,
        run: (editor, args) => {
          if (linkHref(args.href) === null) return false;
          const engine = linkEngineOf(editor);
          if (!engine) return editor.run('setMark', { name: 'link', attrs: { href: args.href } });
          return engine.chain().focus().extendMarkRange('link').setMark('link', { href: args.href }).run();
        },
        can: (editor, args) => linkHref(args.href) !== null && editor.can('setMark', { name: 'link', attrs: args }),
      },
      unsetLink: {
        run: (editor) => {
          const engine = linkEngineOf(editor);
          if (!engine) return editor.run('unsetMark', { name: 'link' });
          return engine.chain().focus().extendMarkRange('link').unsetMark('link').run();
        },
      },
    },
    bubble: [linkBubbleItem],
    advanced: {
      engineExtensions: [
        linkEngineRegistry,
        Link.configure({
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          // A pasted or parsed link is kept by the rule the codec imports by.
          isAllowedUri: (url: string) => linkHref(url) !== null,
        }),
      ],
    },
  });
}
