#!/usr/bin/env node
// Serves the registry's three zones on one local origin, routed by path as production routes them, and an
// index of review links at /__review. Each zone runs its own `wrangler:dev` on the port its wrangler.jsonc
// names; this server only forwards. The routes, the ports and the production origin are read from the
// zones' configs and the web registry, so a route added to a zone is routed here with no edit.
import { createServer, request } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
// typescript's JSON parser reads comments and trailing commas, which wrangler.jsonc carries.
const ts = require('typescript');

/** The port this server answers on; the zones hold 8787 to 8789 and their inspectors 9229 to 9231. */
const PORT = 8780;
const INDEX_PATH = '/__review';
const THEME_PATH = '/__review/theme';

const PRODUCTION = JSON.parse(readFileSync(join(root, 'packages/ui/registry.json'), 'utf8')).homepage;
const { PREVIEW_STYLES: STYLES } = require(join(root, 'apps/native-preview/preview-style.js'));
const { NATIVE_ENGINES } = await import(join(root, 'packages/ui/src/site/constants/native-engines.config.mjs'));
const THEMES = ['light', 'dark'];

const WEB_EDITORS = ['document-editor', 'email-editor', 'sms-editor'];
const NATIVE_EDITOR_DEMOS = [
  'document-editor-demo',
  'document-editor-table-demo',
  'email-editor-demo',
  'email-editor-read-only-demo',
  'sms-editor-demo',
];
/** The folder each engine's web export is served from, under the native zone. */
const PREVIEW_EXPORTS = { nativewind: '/native-preview', uniwind: '/native-preview-uniwind' };

function readWrangler(app) {
  const file = join(root, 'apps', app, 'wrangler.jsonc');
  const { config, error } = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
  if (error) throw new Error(`${file}: ${ts.flattenDiagnosticMessageText(error.messageText, '\n')}`);
  return config;
}

/** registry-ui holds the bare custom domain, so it answers every path no zone's route claims. */
const defaultZone = { app: 'registry-ui', port: readWrangler('registry-ui').dev.port };
const zones = readdirSync(join(root, 'apps'))
  .filter((app) => app.endsWith('-zone'))
  .sort()
  .map((app) => {
    const config = readWrangler(app);
    const patterns = (config.env?.production?.routes ?? []).map((route) =>
      typeof route === 'string' ? route : route.pattern,
    );
    return { app, port: config.dev.port, paths: patterns.map((pattern) => pattern.slice(pattern.indexOf('/'))) };
  });

/**
 * The zone production gives `pathAndQuery` to. A route matches the query too and only a trailing `*`
 * widens it; where two match, the longer pattern is the more specific and wins.
 */
function zoneFor(pathAndQuery) {
  let best = defaultZone;
  let bestLength = -1;
  for (const zone of zones) {
    for (const path of zone.paths) {
      const matches = path.endsWith('*') ? pathAndQuery.startsWith(path.slice(0, -1)) : pathAndQuery === path;
      if (matches && path.length > bestLength) {
        best = zone;
        bestLength = path.length;
      }
    }
  }
  return best;
}

function forward(req, res) {
  const zone = zoneFor(req.url);
  const upstream = request(
    { host: '127.0.0.1', port: zone.port, method: req.method, path: req.url, headers: req.headers },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );
  upstream.on('error', (error) => {
    res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(`${zone.app} on port ${zone.port} did not answer: ${error.message}\n`);
  });
  req.pipe(upstream);
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const query = (params) => `?${new URLSearchParams(params)}`;

/** A local link with its production twin beside it. */
function pair(label, path, productionPath = path) {
  return `<a href="${escape(path)}">${escape(label)}</a> <a class="prod" href="${escape(PRODUCTION + productionPath)}">prod</a>`;
}

/**
 * A link that opens `path` in `theme` on a page that takes no `?theme=`: next-themes reads the reader's
 * stored theme, so the helper stores it, as the header's toggle does, and then opens the page.
 */
function themed(path, theme) {
  return `${THEME_PATH}${query({ set: theme, to: path })}`;
}

/** One row per style, one column per theme; `href(style, theme)` gives the local path and its production twin. */
function matrix(title, href) {
  const rows = STYLES.map((style) => {
    const cells = THEMES.map((theme) => {
      const { local, production } = href(style, theme);
      return `<td>${pair(theme, local, production)}</td>`;
    });
    return `<tr><th>${style}</th>${cells.join('')}</tr>`;
  });
  return `<details><summary>${escape(title)}</summary><table>${rows.join('')}</table></details>`;
}

/** Pages of the web and editor zones take `?style=` and `?theme=` alike, so the production link is the same path. */
const webPage = (path) => (style, theme) => {
  const local = path + query({ style, theme });
  return { local, production: local };
};

/** A native zone page takes `?style=` alone; its theme is the stored one, so production gets the style only. */
const nativePage = (path) => (style, theme) => {
  const production = path + query({ style });
  return { local: themed(production, theme), production };
};

const previewExport = (folder, demo) => (style, theme) => {
  const local = `${folder}/${query({ style, theme, demo })}`;
  return { local, production: local };
};

function indexPage() {
  const zoneRows = [
    ['registry-ui', ['/', '/docs', '/docs/components/base', '/blocks/base']],
    ['registry-editor-docs-zone', ['/docs/editor', ...WEB_EDITORS.map((name) => `/docs/editor/${name}`)]],
    [
      'registry-native-ui-docs-zone',
      ['/native', '/native/docs', ...NATIVE_ENGINES.map((engine) => `/native/components/${engine}`)],
    ],
  ]
    .map(([app, paths]) => `<tr><th>${app}</th><td>${paths.map((path) => pair(path, path)).join('<br>')}</td></tr>`)
    .join('');

  const web = [
    matrix('/docs (registry-ui)', webPage('/docs')),
    ...WEB_EDITORS.flatMap((name) => [
      matrix(`/docs/editor/${name} (docs page)`, webPage(`/docs/editor/${name}`)),
      matrix(`/docs/editor/view/${name}-demo (demo alone)`, webPage(`/docs/editor/view/${name}-demo`)),
    ]),
  ];
  const native = [
    matrix('/native/docs', nativePage('/native/docs')),
    ...NATIVE_ENGINES.flatMap((engine) =>
      WEB_EDITORS.map((name) =>
        matrix(`/native/components/${engine}/${name}`, nativePage(`/native/components/${engine}/${name}`)),
      ),
    ),
  ];
  const exports = NATIVE_ENGINES.flatMap((engine) =>
    NATIVE_EDITOR_DEMOS.map((demo) =>
      matrix(`${PREVIEW_EXPORTS[engine]} ${demo} (${engine} export)`, previewExport(PREVIEW_EXPORTS[engine], demo)),
    ),
  );

  const registry = (prefix, names) =>
    STYLES.map(
      (style) =>
        `<tr><th>${prefix}${style}</th><td>${names.map((name) => pair(name, `/r/styles/${prefix}${style}/${name}.json`)).join(' &middot; ')}</td></tr>`,
    ).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Registry review</title>
<style>
body{font:14px/1.5 system-ui,sans-serif;margin:2rem;max-width:72rem;color:#111}
table{border-collapse:collapse;margin:.5rem 0 1rem}th,td{border:1px solid #ddd;padding:.25rem .5rem;text-align:left;vertical-align:top}
a.prod{font-size:11px;color:#777}summary{cursor:pointer;margin:.25rem 0}h2{margin-top:2rem}code{background:#f3f3f3;padding:0 .25rem}
</style></head><body>
<h1>Registry review</h1>
<p>One origin for the three zones, routed by path as <a href="${PRODUCTION}">${PRODUCTION}</a> routes them. Each link is
followed by <span class="prod" style="color:#777">prod</span>, the same page on production.</p>
<p>Switching: pages of <code>registry-ui</code> and <code>registry-editor-docs-zone</code> take <code>?style=</code> and
<code>?theme=light|dark</code> in the address. Pages of <code>registry-native-ui-docs-zone</code> take <code>?style=</code> only;
their theme is the one stored by the header's theme toggle, so the links here go through <code>${THEME_PATH}</code>, which
stores it first. The native previews' exports take <code>?style=</code>, <code>?theme=</code> and <code>?demo=</code>.
Every page also keeps its own style picker and theme toggle in the header.</p>
<h2>Zones</h2><table>${zoneRows}</table>
<h2>Web: every style, light and dark</h2>${web.join('')}
<h2>Native docs: every style, light and dark</h2>${native.join('')}
<h2>Native editor demos: web exports, both engines</h2>${exports.join('')}
<h2>Registry JSON</h2>
<h3>Web (registry-ui)</h3><table>${registry('base-', ['registry', ...WEB_EDITORS])}</table>
<h3>NativeWind (registry-native-ui-docs-zone)</h3><table>${registry('nativewind-', ['registry', ...WEB_EDITORS])}</table>
<h3>Uniwind (registry-native-ui-docs-zone)</h3><table>${registry('uniwind-', ['registry', ...WEB_EDITORS])}</table>
</body></html>`;
}

/** Stores `set` as next-themes' theme and opens `to`, a path on this origin. */
function themePage(url) {
  const theme = url.searchParams.get('set');
  const to = url.searchParams.get('to') ?? '/';
  if (!THEMES.includes(theme) || !to.startsWith('/') || to.startsWith('//')) return null;
  return `<!doctype html><meta charset="utf-8"><script>localStorage.setItem('theme',${JSON.stringify(theme)});location.replace(${JSON.stringify(to)})</script>`;
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  if (url.pathname === INDEX_PATH || url.pathname === `${INDEX_PATH}/`) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(indexPage());
    return;
  }
  if (url.pathname === THEME_PATH) {
    const page = themePage(url);
    res.writeHead(page ? 200 : 400, { 'content-type': 'text/html; charset=utf-8' });
    res.end(page ?? 'set must be light or dark, and to a path on this origin\n');
    return;
  }
  forward(req, res);
});

/** Resolves once something answers HTTP on `port`, whatever the status. */
async function answers(port) {
  for (;;) {
    const up = await new Promise((resolve) => {
      const probe = request({ host: '127.0.0.1', port, path: '/', method: 'HEAD' }, (answer) => {
        answer.resume();
        resolve(true);
      });
      probe.on('error', () => resolve(false));
      probe.end();
    });
    if (up) return;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

server.listen(PORT, '127.0.0.1', async () => {
  console.log(
    `review server listening on ${PORT}; waiting for ${[defaultZone, ...zones].map((zone) => `${zone.app}:${zone.port}`).join(', ')}`,
  );
  await Promise.all([defaultZone, ...zones].map((zone) => answers(zone.port)));
  console.log(`Review index: http://localhost:${PORT}${INDEX_PATH}`);
});
