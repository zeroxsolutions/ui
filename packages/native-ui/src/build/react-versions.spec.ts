import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const WORKSPACE = join(__dirname, '../../../..');

/**
 * The projects whose React a native renderer draws with. React Native 0.85's renderer throws unless React
 * is the exact version it was built against, so none of them may resolve the web's React.
 */
const NATIVE_SET = ['packages/native-ui', 'apps/native-preview', 'apps/native-preview-uniwind'] as const;

/** The packages that are React itself, whose copies must all be one version in a native project. */
const REACT_PACKAGES = new Set(['react', 'react-dom', 'react-test-renderer']);

/** A peer suffix in a lockfile version, such as `(react@19.3.1)`, that hands a dependency React itself. */
const REACT_PEER = /\((react|react-dom|react-test-renderer)@([^()]+)\)/g;

/** React as the native projects take it, which React Native's renderer requires exactly. */
const NATIVE_REACT = '19.2.3';

function versionResolvedFrom(project: string, name: string): string {
  const manifest = require.resolve(`${name}/package.json`, { paths: [join(WORKSPACE, project)] });
  return (JSON.parse(readFileSync(manifest, 'utf8')) as { version: string }).version;
}

function reactNativePeerOn(project: string, name: string): string | undefined {
  const manifest = require.resolve('react-native/package.json', { paths: [join(WORKSPACE, project)] });
  const peers = (JSON.parse(readFileSync(manifest, 'utf8')) as { peerDependencies?: Record<string, string> })
    .peerDependencies;
  return peers?.[name];
}

/**
 * Whether the caret range `range`, such as `^19.2.3`, admits `version`.
 * @throws for a range of another form, which this spec would have to learn to read
 */
function caretAdmits(range: string, version: string): boolean {
  const bounds = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (bounds === null) throw new Error(`Cannot read the range ${range}`);
  const [major, minor, patch] = bounds.slice(1).map(Number);
  const [vMajor, vMinor, vPatch] = version.split('.').map(Number);
  if (vMajor !== major) return false;
  return vMinor !== minor ? vMinor > minor : vPatch >= patch;
}

/**
 * Each React package the importer `project` of `pnpm-lock.yaml` resolves, directly or as a peer suffix of
 * another dependency, as `name@version` with the dependency that carries it, each once.
 */
function reactCopiesInImporter(lockfile: string, project: string): string[] {
  const importers = lockfile.slice(lockfile.indexOf('\nimporters:\n'), lockfile.indexOf('\npackages:\n'));
  const start = importers.indexOf(`\n  ${project}:\n`);
  if (start === -1) throw new Error(`pnpm-lock.yaml has no importer ${project}`);
  const end = importers.slice(start + 1).search(/\n {2}\S/);
  const block = end === -1 ? importers.slice(start) : importers.slice(start, start + 1 + end);
  const copies: string[] = [];
  let dependency = '';
  for (const line of block.split('\n')) {
    const key = /^ {6}'?([^':]+)'?:$/.exec(line);
    if (key) dependency = key[1];
    const version = /^ {8}version: (.+)$/.exec(line)?.[1];
    if (version === undefined) continue;
    if (REACT_PACKAGES.has(dependency)) copies.push(`${dependency}@${version.replace(/\(.*$/, '')} (declared)`);
    for (const [, name, peer] of version.matchAll(REACT_PEER)) copies.push(`${name}@${peer} (via ${dependency})`);
  }
  return [...new Set(copies)];
}

describe('React in the native projects', () => {
  it.each(NATIVE_SET)('%s resolves the React that React Native renders with', (project) => {
    expect(versionResolvedFrom(project, 'react')).toBe(NATIVE_REACT);
  });

  it.each(NATIVE_SET)("%s resolves a React that its React Native's peer range admits", (project) => {
    const range = reactNativePeerOn(project, 'react');
    expect(range).toBeDefined();
    expect(caretAdmits(range ?? '', versionResolvedFrom(project, 'react'))).toBe(true);
  });

  it.each(NATIVE_SET)('the lockfile gives %s one React version, the native one', (project) => {
    const lockfile = readFileSync(join(WORKSPACE, 'pnpm-lock.yaml'), 'utf8');
    const copies = reactCopiesInImporter(lockfile, project);

    expect(copies.length).toBeGreaterThan(0);
    expect(copies.filter((copy) => !copy.includes(`@${NATIVE_REACT}`))).toEqual([]);
  });
});
