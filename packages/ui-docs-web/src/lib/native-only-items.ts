import nativeRegistry from '@zeroxsolutions/native-ui/registry.json';
import webRegistry from '@zeroxsolutions/ui/registry.json';
import { DEFAULT_COMPONENT_BASE } from '@zeroxsolutions/ui/site/constants/component-bases';
import type { RoleItem } from '@zeroxsolutions/ui/site/lib/role-groups';

import { NATIVE_ITEM_SUMMARIES } from '../constants/native-item-summaries';
import { componentRoute } from '../routes';

/** A native `registry.json` item, as far as the list reads it. */
interface NativeItem {
  name: string;
  type: string;
  title: string;
  files?: { path: string }[];
}

/** The native items with no shadcn primitive behind them, in the order the sidebar lists them. */
const FOUNDATIONS = ['theme', 'text', 'icon'];

/** Where the native registry keeps its animated icons, which the icons page lists instead. */
const NATIVE_ICONS = 'src/registry/icons/';

/**
 * Every native item the web registry lacks, as the components list shows it after the web items: shadcn's
 * primitives ported to native under `Primitives`, A to Z, then `theme`, `text` and `icon` under
 * `React Native foundations`. Each links to `/docs/components/base/<name>` where `writtenDocsPage` answers that
 * the page is written. Throws for an item `summaries` has no line for. A server module: a client component that
 * imported it would ship the native registry to the browser.
 */
export function nativeOnlyListItems(
  writtenDocsPage: (href: string) => string | undefined,
  summaries: Readonly<Record<string, string>> = NATIVE_ITEM_SUMMARIES,
): RoleItem[] {
  const web = new Set(webRegistry.items.map((item) => item.name));
  const nativeOnly = nativeRegistry.items.filter(
    (item: NativeItem) =>
      (item.type === 'registry:ui' || item.type === 'registry:theme') &&
      !web.has(item.name) &&
      !(item.files?.[0]?.path ?? '').startsWith(NATIVE_ICONS),
  );
  const listed = (item: NativeItem, category: string): RoleItem => {
    const description = summaries[item.name];
    if (description === undefined) throw new Error(`nativeOnlyListItems: "${item.name}" has no summary`);
    return {
      name: item.name,
      title: item.title,
      description,
      category,
      role: '',
      href: writtenDocsPage(componentRoute.build({ base: DEFAULT_COMPONENT_BASE, name: item.name })),
    };
  };
  const primitives = nativeOnly
    .filter((item) => !FOUNDATIONS.includes(item.name))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((item) => listed(item, 'Primitives'));
  const foundations = FOUNDATIONS.flatMap((name) => nativeOnly.filter((item) => item.name === name)).map((item) =>
    listed(item, 'React Native foundations'),
  );
  return [...primitives, ...foundations];
}
