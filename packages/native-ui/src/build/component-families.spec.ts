import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { familyFindings } from './component-families';

const PROJECT = join(__dirname, '../..');
const SRC = join(PROJECT, 'src');

/** The folders of composed items, demos, the preview and the two apps that draw it, whose files are each one family. */
const FAMILIES = [
  ...['components', 'lib'].map((folder) => join(SRC, 'registry', folder)),
  join(SRC, 'examples'),
  join(SRC, 'preview'),
  ...['native-preview', 'native-preview-uniwind'].map((app) => join(PROJECT, '../../apps', app, 'src')),
];

/** The vendored design system and the generated icons, which no family rule decides. */
const SKIPPED = [join(SRC, 'registry/ui'), join(SRC, 'registry/icons/lucide')];

/** Each `.tsx` source under `directory`; a spec and the `SKIPPED` folders are none. */
function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return SKIPPED.includes(path) ? [] : sources(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.spec.tsx') ? [path] : [];
  });
}

/**
 * The names kept on purpose, each `<rule> <path under the package> <name>`, with why the family rules do not
 * decide them.
 */
const KEPT: Record<string, string> = {
  'name-off-root src/registry/lib/charts.tsx AreaChart': "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx BarChart': "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx CartesianChart':
    "a twin of Recharts' own component of that name, which its charts are drawn by",
  'name-off-root src/registry/lib/charts.tsx DefaultLegendContent':
    "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx DefaultTooltipContent':
    "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx LineChart': "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx PieChart': "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx RadarChart': "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx RadialBarChart':
    "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx ResponsiveContainer':
    "a twin of Recharts, whose exported names are the library's",
  'name-off-root src/registry/lib/charts.tsx Text': "a twin of Recharts, whose exported names are the library's",
};

describe('the component families', () => {
  const found = FAMILIES.flatMap(sources)
    .flatMap((file) => familyFindings([file]))
    .map(({ rule, file, name }) => `${rule} ${relative(PROJECT, file)} ${name}`);

  it('finds no component off the house rules beyond the kept ones', () => {
    expect(found.filter((entry) => !(entry in KEPT))).toEqual([]);
  });

  it('keeps no entry that no longer occurs', () => {
    expect(Object.keys(KEPT).filter((entry) => !found.includes(entry))).toEqual([]);
  });
});

describe('a component declared inside another declaration', () => {
  let directory: string;
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'families-'));
  });
  afterEach(() => rmSync(directory, { recursive: true }));

  /** The `name-off-root` and `arrow-component` findings in `source` as the file `trip-card.tsx`. */
  function found(source: string): string[] {
    const file = join(directory, 'trip-card.tsx');
    writeFileSync(file, source);
    return familyFindings([file])
      .filter(({ rule }) => rule === 'name-off-root' || rule === 'arrow-component')
      .map(({ rule, name }) => `${rule} ${name}`);
  }

  it('is found in the body of a function', () => {
    expect(found('function trip() { function Fare() { return <b />; } return Fare; }')).toEqual(['name-off-root Fare']);
  });

  it('is found as the function a function returns', () => {
    expect(found('function trip() { return function Fare() { return <b />; }; }')).toEqual(['name-off-root Fare']);
  });

  it('is found as an arrow in a function', () => {
    expect(found('function trip() { const Fare = () => <b />; return Fare; }')).toEqual([
      'arrow-component Fare',
      'name-off-root Fare',
    ]);
  });

  it('is found in an object, as a function, an arrow or a method', () => {
    expect(
      found('const parts = { Text: function Fare() { return <b />; }, Seat: () => <b />, Gate() { return <b />; } };'),
    ).toEqual(['arrow-component Seat', 'name-off-root Fare', 'name-off-root Seat', 'name-off-root Gate']);
  });

  it('is one component where a wrapper takes a function of its own name', () => {
    expect(found('const Fare = memo(function Fare() { return <b />; });')).toEqual([
      'arrow-component Fare',
      'name-off-root Fare',
    ]);
  });
});
