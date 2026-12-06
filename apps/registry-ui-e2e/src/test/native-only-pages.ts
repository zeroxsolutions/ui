import { type APIRequestContext, expect } from '@playwright/test';

interface RegistryIndex {
  items: { name: string; type: string; title: string; files?: { path: string }[] }[];
}

async function registryIndex(request: APIRequestContext, style: string): Promise<RegistryIndex> {
  const response = await request.get(`/r/styles/${style}/registry.json`);
  expect(response.status(), style).toBe(200);
  return (await response.json()) as RegistryIndex;
}

/**
 * Every native item the web registry lacks, as the site serves both registries: the items owed a page of their own
 * at `/docs/components/base/<name>`, with the animated icons left to the icons page.
 */
export async function nativeOnlyPages(request: APIRequestContext): Promise<{ name: string; title: string }[]> {
  const web = new Set((await registryIndex(request, 'base-nova')).items.map(({ name }) => name));
  const pages = (await registryIndex(request, 'nativewind-nova')).items
    .filter(
      (item) =>
        (item.type === 'registry:ui' || item.type === 'registry:theme') &&
        !web.has(item.name) &&
        !(item.files?.[0]?.path ?? '').startsWith('registry/icons/'),
    )
    .map(({ name, title }) => ({ name, title }));
  expect(pages.map(({ name }) => name)).toContain('text');
  return pages;
}
