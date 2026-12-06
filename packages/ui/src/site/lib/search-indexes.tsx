import type { SearchClient } from 'fumadocs-core/search/client';
import type { ReactNode } from 'react';

import type { SearchDialogFound } from '../../../registry/bases/base-ui/components/navigation/search-dialog';

type Found = Awaited<ReturnType<SearchClient['search']>>;

/** `text` with each term the index marked drawn in bold, and a heading's code ticks left out. */
function marked(text: string): ReactNode {
  return text
    .replaceAll('`', '')
    .split(/<mark>(.*?)<\/mark>/g)
    .map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part));
}

/**
 * The headings and text `found`, each once. A page is left out, since the search lists every page by name, and so is
 * a one-word text, which says nothing a page's name does not.
 */
function worthListing(found: Found): Found {
  return found.filter(
    (item, index) =>
      item.type !== 'page' &&
      !(item.type === 'text' && item.content.trim().split(/\s+/).length <= 1) &&
      index === found.findIndex((other) => other.content === item.content),
  );
}

/**
 * What `indexes` find for `query`, in their order; a place two of them hold is listed once, from the first. An index
 * that fails is reported, and the rest are listed as incomplete.
 * @throws the first index's failure where every index fails
 */
async function searchIndexes(indexes: readonly SearchClient[], query: string): Promise<SearchDialogFound> {
  const answers = await Promise.allSettled(indexes.map((index) => index.search(query)));
  const failures = answers.flatMap((answer) => (answer.status === 'rejected' ? [answer] : []));
  if (failures[0] && failures.length === answers.length) throw failures[0].reason;
  for (const failure of failures) reportError(failure.reason);
  const seen = new Set<string>();
  const found: Found = [];
  for (const answer of answers) {
    if (answer.status === 'rejected') continue;
    found.push(...answer.value.filter((item) => !seen.has(item.url)));
    for (const item of answer.value) seen.add(item.url);
  }
  return {
    results: worthListing(found).map((item) => ({ title: marked(item.content), url: item.url })),
    incomplete: failures.length > 0,
  };
}

export { searchIndexes };
