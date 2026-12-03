import { type APIRequestContext, expect, test } from '@playwright/test';

/** A script of the export, by the path the page and its chunks load it from. */
const SCRIPT = /\/native-preview(?:-uniwind)?\/_expo\/static\/js\/web\/[\w.-]+\.js/g;

/**
 * The versions React and its renderers state in a bundle: React's and React DOM's `version` export, read where
 * it follows their last hook export (`useTransition`, `useFormStatus`), and the `version` and
 * `reconcilerVersion` a renderer reports to the devtools. A bundled `package.json` that names React, such as a
 * dependency's own devDependencies, is not one of them, and neither is another library's `version`, such as
 * the one Cytoscape, under the editor's Mermaid, exports.
 */
const REACT_VERSION =
  /\.(?:useTransition|useFormStatus)=function\(\)\{[^}]*\},\w+\.version="(\d+\.\d+\.\d+)"|version:"(\d+\.\d+\.\d+)",rendererPackageName|reconcilerVersion:"(\d+\.\d+\.\d+)"/g;

/** The slot of the web editor's content, which a script holds once the editor's DOM component is bundled. */
const EDITOR_CONTENT_SLOT = '"document-editor-content"';

/**
 * The text of every script the export at `base` loads: the ones its page names, and every chunk those
 * name in turn.
 */
async function exportScripts(request: APIRequestContext, base: string): Promise<string[]> {
  const page = await (await request.get(`${base}/index.html`)).text();
  const pending = [...page.matchAll(SCRIPT)].map(([path]) => path);
  const seen = new Set<string>();
  const texts: string[] = [];
  for (let path = pending.pop(); path !== undefined; path = pending.pop()) {
    if (seen.has(path)) continue;
    seen.add(path);
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    const text = await response.text();
    texts.push(text);
    pending.push(...[...text.matchAll(SCRIPT)].map(([found]) => found));
  }
  return texts;
}

for (const base of ['/native-preview', '/native-preview-uniwind']) {
  test(`the ${base.slice(1)} export carries one React version, the DOM content's included`, async ({ request }) => {
    const scripts = await exportScripts(request, base);
    const versions = new Set(
      scripts.flatMap((text) => [...text.matchAll(REACT_VERSION)].map((match) => match.slice(1).find(Boolean))),
    );

    expect(scripts.length).toBeGreaterThan(1);
    expect(scripts.some((text) => text.includes(EDITOR_CONTENT_SLOT))).toBe(true);
    expect([...versions]).toEqual(['19.2.3']);
  });
}
