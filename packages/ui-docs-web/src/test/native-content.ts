/**
 * Reads a native docs page as the units a web page must keep of it, and a web page as the text those units are
 * looked for in, for the spec that holds every moved native sentence to a home on a web page.
 */

/**
 * The native docs' links, in the order they are rewritten, and the web address each becomes. `<engine>` is either
 * engine; a `#<id>` anchor is kept after the query.
 */
const NATIVE_LINKS: readonly [pattern: RegExp, replacement: string][] = [
  [
    /\/native\/components\/(?:nativewind|uniwind)\/(document-editor|email-editor|sms-editor)(#[\w-]+)?(?![\w/-])/g,
    '/docs/editor/$1?platform=react-native$2',
  ],
  [
    /\/native\/components\/(?:nativewind|uniwind)\/([a-z0-9-]+)(#[\w-]+)?(?![\w/-])/g,
    '/docs/components/base/$1?platform=react-native$2',
  ],
  [/\/native\/components\/(?:nativewind|uniwind)(?![\w/-])/g, '/docs/components/base'],
  [/\/native\/docs\/installation(#[\w-]+)?(?![\w/-])/g, '/docs/installation?platform=react-native$1'],
  [/\/native\/docs\/brand-marks(#[\w-]+)?(?![\w/-])/g, '/docs/packages/icons?platform=react-native$1'],
  [/\/native\/docs(?![\w/-])/g, '/docs'],
];

/** A line that is only a tag of a component the web pages draw another way, or not at all. */
const DROPPED_TAG = /^\s*<\/?(NativePreview|AddCommand|EngineTabs|EngineTab|ComponentsJson|ComponentsList)\b[^>]*>\s*$/;

/** A table's delimiter row, which a formatter redraws to the widths of its columns. */
const TABLE_DELIMITER = /^\s*\|[\s|:-]+\|\s*$/;

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^\s*#{1,6}\s+/;
const LIST_ITEM = /^\s*(?:[-*+]|\d+\.)\s+/;

function collapsed(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function withWebLinks(text: string): string {
  return NATIVE_LINKS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);
}

/** `mdx` without its frontmatter, and the frontmatter's `description`, unquoted. */
function splitFrontmatter(mdx: string): { body: string; description?: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(mdx);
  if (!match) return { body: mdx };
  const value = /^description:\s*(.*)$/m.exec(match[1] ?? '')?.[1]?.trim();
  const description = value && /^(['"])[\s\S]*\1$/.test(value) ? value.slice(1, -1) : value;
  return { body: mdx.slice(match[0].length), description };
}

/** The sentences of a paragraph, split after a full stop, a question or an exclamation mark. */
function sentences(paragraph: string): string[] {
  return collapsed(withWebLinks(paragraph))
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
}

/**
 * What a web page must hold of the native page `mdx`: each sentence of its prose, each row of its tables and each
 * fenced block whole, with its links rewritten to the web pages and its whitespace collapsed. The frontmatter is
 * dropped, but for the description of a `nativeOnly` page, which has no web page whose description says it. Tags of
 * the native previews, install commands, engine tabs, `components.json` and components list are dropped, since the
 * web pages draw them another way. A heading counts as a sentence, and a native-only page's "Differences from the
 * web" as "Differences from upstream".
 */
export function nativeUnits(mdx: string, nativeOnly: boolean): string[] {
  const { body, description } = splitFrontmatter(mdx);
  const units: string[] = nativeOnly && description ? sentences(description) : [];
  const lines = body.split('\n');
  let paragraph: string[] = [];
  const flush = (): void => {
    if (paragraph.length > 0) units.push(...sentences(paragraph.join(' ')));
    paragraph = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const fence = FENCE.exec(line)?.[1];
    if (fence) {
      flush();
      const block = [line];
      while (++i < lines.length) {
        block.push(lines[i] ?? '');
        if ((lines[i] ?? '').trim().startsWith(fence)) break;
      }
      units.push(collapsed(withWebLinks(block.join('\n'))));
    } else if (line.trim() === '' || DROPPED_TAG.test(line)) {
      flush();
    } else if (line.trim().startsWith('|')) {
      flush();
      if (!TABLE_DELIMITER.test(line)) units.push(collapsed(withWebLinks(line)));
    } else if (HEADING.test(line)) {
      flush();
      const heading = line.replace(HEADING, '');
      units.push(
        ...sentences(
          nativeOnly && collapsed(heading) === 'Differences from the web' ? 'Differences from upstream' : heading,
        ),
      );
    } else if (LIST_ITEM.test(line)) {
      flush();
      paragraph.push(line.replace(LIST_ITEM, ''));
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return units;
}

/** The text of a web page's `mdx` that `nativeUnits` are looked for in: its heading markers stripped, its whitespace collapsed. */
export function pageText(mdx: string): string {
  return collapsed(mdx.replace(/^\s*#{1,6}\s+/gm, ''));
}
