import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { familyFindings } from './component-families';

const PROJECT = join(__dirname, '../..');
const SRC = join(PROJECT, 'src');

/** The folders of composed items, demos and the preview, whose files are each one family. */
const FAMILIES = [
  ...['components', 'lib'].map((folder) => join(SRC, 'registry', folder)),
  join(SRC, 'examples'),
  join(SRC, 'preview'),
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
    "a twin of Recharts, whose exported names are the library's",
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

/**
 * Where a family still departs from the house rules, each `<rule> <path under the package> <name>`. A task that
 * brings a file to the rules deletes its entries.
 */
const OPEN: readonly string[] = [
  'arrow-component src/registry/components/data-display/image-preview.tsx Checkerboard',
  'arrow-component src/registry/components/general/animated-grid-pattern.tsx GridCanvas',
  'arrow-component src/registry/components/general/meteors.tsx MeteorStreak',
  'class-const src/registry/components/data-display/markdown-view.tsx ROOT_TEXT',
  'name-off-root src/examples/avatar-picker-demo.tsx UploadPaneCopy',
  'name-off-root src/examples/chart-demo.tsx ChartAreaExample',
  'name-off-root src/examples/chart-demo.tsx ChartBarExample',
  'name-off-root src/examples/chart-demo.tsx ChartFirstExample',
  'name-off-root src/examples/chart-demo.tsx ChartInteractiveExample',
  'name-off-root src/examples/chart-demo.tsx ChartLineExample',
  'name-off-root src/examples/chart-demo.tsx ChartPieExample',
  'name-off-root src/examples/chart-demo.tsx ChartRadarExample',
  'name-off-root src/examples/chart-demo.tsx ChartRadialExample',
  'name-off-root src/examples/chart-demo.tsx ChartRtlExample',
  'name-off-root src/examples/message-demo.tsx MeAvatar',
  'name-off-root src/examples/message-demo.tsx RabbitAvatar',
  'name-off-root src/examples/navigation-menu-demo.tsx ListItem',
  'name-off-root src/examples/sidebar-demo.tsx Header',
  'name-off-root src/examples/sidebar-demo.tsx NavMain',
  'name-off-root src/examples/sidebar-demo.tsx NavMainItem',
  'name-off-root src/examples/sidebar-demo.tsx NavProjects',
  'name-off-root src/examples/sidebar-demo.tsx NavUser',
  'name-off-root src/examples/sidebar-demo.tsx TeamSwitcher',
  'name-off-root src/examples/sidebar-demo.tsx UserAvatar',
  'name-off-root src/examples/trace-demo.tsx SourcesRow',
  'name-off-root src/examples/trace-demo.tsx ThinkingRow',
  'name-off-root src/examples/trace-demo.tsx ToolRow',
  'name-off-root src/preview/preview.tsx DemoList',
  'name-off-root src/registry/components/data-display/image-preview.tsx Checkerboard',
  'name-off-root src/registry/components/data-display/markdown-view.tsx InheritedText',
  'name-off-root src/registry/components/general/animated-grid-pattern.tsx FadingCell',
  'name-off-root src/registry/components/general/animated-grid-pattern.tsx GridCanvas',
  'name-off-root src/registry/components/general/meteors.tsx Meteor',
  'name-off-root src/registry/components/general/meteors.tsx MeteorStreak',
  'name-off-root src/registry/lib/brand-mark.tsx AiProviderIcon',
  'name-off-root src/registry/lib/charts.tsx ChartSurface',
  'name-off-root src/registry/lib/charts.tsx DrawnLine',
  'name-off-root src/registry/lib/charts.tsx GrowingBar',
  'name-off-root src/registry/lib/charts.tsx GrowingPath',
  'name-off-root src/registry/lib/charts.tsx LegendBox',
  'name-off-root src/registry/lib/charts.tsx PolarGridDrawing',
  'name-off-root src/registry/lib/charts.tsx ShownWhenDrawn',
  'name-off-root src/registry/lib/charts.tsx SweptSector',
  'name-off-root src/registry/lib/charts.tsx TooltipBox',
  'name-off-root src/registry/lib/highlighter.tsx HighlightedTokens',
];

describe('the component families', () => {
  const found = FAMILIES.flatMap(sources)
    .flatMap((file) => familyFindings([file]))
    .map(({ rule, file, name }) => `${rule} ${relative(PROJECT, file)} ${name}`);

  it('finds no component off the house rules beyond the open list', () => {
    expect(found.filter((entry) => !(entry in KEPT) && !OPEN.includes(entry))).toEqual([]);
  });

  it('keeps no open entry that no longer occurs', () => {
    expect(OPEN.filter((entry) => !found.includes(entry))).toEqual([]);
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
