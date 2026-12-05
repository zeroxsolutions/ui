import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { aliasImports, emitSource, type UpstreamStyle } from './emit';
import { parseSlotMap } from './slot-map';
import { translateClasses, type Engine } from './translate';
import { WEB_ROOT } from './web-closure';

const SNAPSHOT_PATH = require.resolve('@zeroxsolutions/shadcn-upstream/snapshot/style-vega.css');
const NOVA_SNAPSHOT_PATH = require.resolve('@zeroxsolutions/shadcn-upstream/snapshot/style-nova.css');
const STYLES_PATH = join(__dirname, '../../dist/r/styles');
const REGISTRY_PATH = join(__dirname, '../../registry.json');
const ENGINES = ['nativewind', 'uniwind'] as const satisfies readonly Engine[];
const OTHER_ENGINE_PACKAGE = {
  nativewind: /uniwind/i,
  uniwind: /nativewind|react-native-css-interop/i,
} as const satisfies Record<Engine, RegExp>;
const TAILWIND_MERGE = {
  nativewind: 'tailwind-merge@^2',
  uniwind: 'tailwind-merge@^3',
} as const satisfies Record<Engine, string>;

/** The version of each native package in the Expo SDK this package installs. */
const SDK_VERSIONS = JSON.parse(readFileSync(require.resolve('expo/bundledNativeModules.json'), 'utf8')) as Record<
  string,
  string
>;

/** The engine version each install check app ran, and so the lowest the icon item may declare. */
const INSTALL_CHECKED_ENGINE = {
  nativewind: 'nativewind@^4.2.7',
  uniwind: 'uniwind@^1.14.0',
} as const satisfies Record<Engine, string>;

const slots = parseSlotMap(readFileSync(SNAPSHOT_PATH, 'utf8'));
const novaSlots = parseSlotMap(readFileSync(NOVA_SNAPSHOT_PATH, 'utf8'));
const vega: UpstreamStyle = { name: 'vega', slots };
const nova: UpstreamStyle = { name: 'nova', slots: novaSlots };

function viewClasses(slot: string, engine: Engine): string[] {
  return translateClasses(slots.get(slot) ?? [], engine, 'view').classes;
}

describe('emitSource', () => {
  it.each(ENGINES)("replaces each view token with its slot's classes for %s", (engine) => {
    const emitted = emitSource("cva('cn-button cn-button-variant-default')", vega, engine, 'button.tsx');

    const classes = [...viewClasses('cn-button', engine), ...viewClasses('cn-button-variant-default', engine)];
    expect(emitted).toBe(`cva('${classes.join(' ')}')`);
  });

  it('replaces a text token with the slot classes a label takes', () => {
    const emitted = emitSource("cva('cn-button-variant-default/text')", vega, 'uniwind', 'button.tsx');

    expect(emitted).toBe("cva('text-primary-foreground')");
  });

  it("replaces a size token with the classes the emitted style's own slot gives that size", () => {
    const style = (name: string, height: string): UpstreamStyle => ({
      name,
      slots: new Map([['cn-button-size-default', [height, 'px-2.5']]]),
    });

    for (const engine of ENGINES) {
      expect(emitSource("'cn-button-size-default'", style('vega', 'h-9'), engine, 'button.tsx')).toBe("'h-9 px-2.5'");
      expect(emitSource("'cn-button-size-default'", style('nova', 'h-8'), engine, 'button.tsx')).toBe("'h-8 px-2.5'");
    }
  });

  it("spaces Card by the steps the emitted style's own Card slot defines", () => {
    expect(emitSource("'cn-card-header@size=sm'", vega, 'uniwind', 'card.tsx')).toBe("'px-4'");
    expect(emitSource("'cn-card-header@size=sm'", nova, 'uniwind', 'card.tsx')).toBe("'px-3'");
  });

  it('renames a Tailwind 4 step to its Tailwind 3 name for nativewind only', () => {
    expect(emitSource("'cn-button-variant-outline'", vega, 'nativewind', 'button.tsx')).toContain('shadow-sm');
    expect(emitSource("'cn-button-variant-outline'", vega, 'uniwind', 'button.tsx')).toContain('shadow-xs');
  });

  it('replaces an icon token with the size the slot gives an icon', () => {
    const emitted = emitSource("cva('cn-button/icon cn-button-size-xs/icon')", vega, 'uniwind', 'button.tsx');

    expect(emitted).toBe("cva('size-4 size-3')");
  });

  it('removes a token whose translation is empty, with its space', () => {
    const emitted = emitSource(
      "['flex-row cn-button-size-icon/text', 'cn-button-size-icon/text']",
      vega,
      'uniwind',
      'button.tsx',
    );

    expect(emitted).toBe("['flex-row', '']");
  });

  it('leaves a string literal with no token as it was', () => {
    const source = "const a = 'items-center  justify-center';";

    expect(emitSource(source, vega, 'uniwind', 'button.tsx')).toBe(source);
  });

  it('drops a line comment run that describes the tokens', () => {
    const source = [
      '// A `cn-<slot>` token stands for a slot,',
      '// replaced by the build.',
      "const a = 'cn-button-size-icon';",
    ].join('\n');

    expect(emitSource(source, vega, 'uniwind', 'button.tsx')).toBe("const a = 'size-9';");
  });

  it('throws on a slot Vega does not declare, naming the file and the registry', () => {
    expect(() => emitSource("'cn-buton'", vega, 'uniwind', 'button.tsx')).toThrow(
      'Unknown slot cn-buton in button.tsx (uniwind-vega)',
    );
  });

  it('throws when a slot holds a class with no rule, naming the registry', () => {
    const custom = new Map([['cn-thing', ['starting:h-9']]]);

    expect(() => emitSource("'cn-thing'", { name: 'vega', slots: custom }, 'nativewind', 'thing.tsx')).toThrow(
      'Untranslated starting:h-9 in cn-thing (nativewind-vega)',
    );
  });

  it.each(ENGINES)('replaces a state token with the classes Vega puts behind that state for %s', (engine) => {
    const emitted = emitSource("['cn-switch', 'cn-switch@checked']", vega, engine, 'switch.tsx');

    expect(emitted).toBe(`['${viewClasses('cn-switch', engine).join(' ')}', 'bg-primary']`);
  });

  it('replaces a compound state token and a text state token', () => {
    expect(emitSource("'cn-switch-thumb@size=sm+checked'", vega, 'nativewind', 'switch.tsx')).toBe(
      "'translate-x-[10px]'",
    );
    expect(emitSource("'cn-checkbox/text@checked'", vega, 'uniwind', 'checkbox.tsx')).toBe("'text-primary-foreground'");
  });

  it('throws on a state outside the state vocabulary, naming the slot, the file and the registry', () => {
    expect(() => emitSource("'cn-switch@cheked'", vega, 'uniwind', 'switch.tsx')).toThrow(
      'Unknown state cheked for cn-switch in switch.tsx (uniwind-vega)',
    );
  });

  it('throws on a state token whose translation is empty, so a typo cannot ship as nothing', () => {
    expect(() => emitSource("'cn-switch@pressed'", vega, 'uniwind', 'switch.tsx')).toThrow(
      'Empty state pressed for cn-switch in switch.tsx (uniwind-vega)',
    );
    expect(() => emitSource("'cn-switch/text@checked'", vega, 'uniwind', 'switch.tsx')).toThrow(
      'Empty state checked for cn-switch in switch.tsx (uniwind-vega)',
    );
  });

  it('removes a state token another style puts classes behind and this style does not', () => {
    const source = "'cn-toggle-group@spacing=0+variant=outline'";

    expect(emitSource(source, nova, 'uniwind', 'toggle-group.tsx', [slots])).toBe("''");
    expect(emitSource(source, vega, 'uniwind', 'toggle-group.tsx', [novaSlots])).toBe("'shadow-xs'");
  });

  it('throws on a state token no style puts a class behind, so a typo cannot ship as nothing', () => {
    expect(() => emitSource("'cn-switch@pressed'", nova, 'uniwind', 'switch.tsx', [slots])).toThrow(
      'Empty state pressed for cn-switch in switch.tsx (uniwind-nova)',
    );
  });

  it('removes a slot this style lacks and another style declares, as upstream draws nothing for it', () => {
    const other = new Map([['cn-only-elsewhere', ['p-2']]]);

    expect(emitSource("'flex-row cn-only-elsewhere'", vega, 'uniwind', 'thing.tsx', [other])).toBe("'flex-row'");
  });

  it('throws on a slot no style declares, so a typo cannot ship as nothing', () => {
    const other = new Map([['cn-only-elsewhere', ['p-2']]]);

    expect(() => emitSource("'cn-only-elswhere'", vega, 'uniwind', 'thing.tsx', [other])).toThrow(
      'Unknown slot cn-only-elswhere in thing.tsx (uniwind-vega)',
    );
  });

  it('throws when a token is left outside a quoted string', () => {
    expect(() => emitSource('const a = `cn-button`;', vega, 'uniwind', 'button.tsx')).toThrow(
      'Unreplaced cn-button in button.tsx',
    );
  });
});

describe('aliasImports', () => {
  it("points a ui file's relative imports at the consumer's aliases", () => {
    const source = "import { cn } from '../lib/utils';\nimport { Text } from './text';";

    expect(aliasImports(source, 'ui/button.tsx')).toBe(
      "import { cn } from '@/lib/utils';\nimport { Text } from '@/components/ui/text';",
    );
  });

  it("points a composed component's relative imports at the consumer's ui and lib aliases", () => {
    const source = "import { cn } from '../../lib/utils';\nimport { Input } from '../../ui/input';";

    expect(aliasImports(source, 'components/data-entry/password-input.tsx')).toBe(
      "import { cn } from '@/lib/utils';\nimport { Input } from '@/components/ui/input';",
    );
  });

  it("points a composed component's import of another at the consumer's components alias", () => {
    const source = "import { StatusIndicator } from '../feedback/status-indicator';";

    expect(aliasImports(source, 'components/data-display/pressable-card.tsx')).toBe(
      "import { StatusIndicator } from '@/components/feedback/status-indicator';",
    );
  });

  it("points an import of an animated icon at the consumer's components/general, where the icon lands", () => {
    const source = "import { CopyIcon } from '../../icons/lucide/copy-icon';";

    expect(aliasImports(source, 'components/feedback/copy-button.tsx')).toBe(
      "import { CopyIcon } from '@/components/general/lucide/copy-icon';",
    );
  });

  it("points a lazily loaded component's import at the consumer's components alias", () => {
    const source = "const Panel = lazy(() => import('./layout-panel').then((loaded) => loaded));";

    expect(aliasImports(source, 'components/editor/editor-panels.tsx')).toBe(
      "const Panel = lazy(() => import('@/components/editor/layout-panel').then((loaded) => loaded));",
    );
  });

  it('leaves a package import alone', () => {
    const source = "import { Pressable } from 'react-native';";

    expect(aliasImports(source, 'ui/button.tsx')).toBe(source);
  });

  it('rewrites an import of a hook to the hooks alias', () => {
    expect(aliasImports("import { useX } from '../hooks/use-x';", 'ui/code-block.tsx')).toBe(
      "import { useX } from '@/hooks/use-x';",
    );
  });

  it('throws on a relative import outside ui, components, lib and hooks', () => {
    expect(() => aliasImports("import x from '../theme/x';", 'ui/button.tsx')).toThrow(
      'No alias for ../theme/x in ui/button.tsx',
    );
  });
});

interface BuiltItem {
  name: string;
  type: string;
  categories?: string[];
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; type: string; target?: string; content: string }[];
}

/** The alias placeholder each folder of `registry/` installs under; an icon set lands in `general/` of components. */
const ALIAS_TARGETS: ReadonlyMap<string, string> = new Map([
  ['ui', '@ui'],
  ['components', '@components'],
  ['icons', '@components/general'],
  ['lib', '@lib'],
  ['hooks', '@hooks'],
]);

/**
 * Where a built file lands, as a target the shadcn CLI resolves through the consumer's `components.json`
 * aliases: its path below `registry/<folder>/` under that folder's placeholder. A plain target is read from
 * the project root, whatever the consumer's aliases name, and a file with none keeps only what follows a folder
 * named like the alias's last segment, so a renamed components alias drops a component's kind folder. A
 * `registry:file` is a root file beside `global.css`, written as a `~/` target.
 * @returns the target, or undefined for a file under a folder no placeholder covers
 */
function aliasTarget({ path, type }: { path: string; type: string }): string | undefined {
  const [root, folder = '', ...below] = path.split('/');
  if (type === 'registry:file') return `~/${below.join('/')}`;
  const placeholder = ALIAS_TARGETS.get(folder);
  return root === 'registry' && placeholder !== undefined && below.length > 0
    ? `${placeholder}/${below.join('/')}`
    : undefined;
}

/** The packages every app the registry installs into holds: it is an Expo app. */
const PLATFORM_PACKAGES: ReadonlySet<string> = new Set(['react', 'react-native', 'expo']);
const BARE_WEIGHT = /\bfont-(?:normal|medium|semibold|bold)\b|fontWeight/;
const IMPORT_SPECIFIER = /from '([^']+)'/g;
// An item under components/ui, or a composed one under components/<category>, such as a status indicator.
const ALIASED_ITEM = /^@\/(?:components\/(?!general\/[\w-]+\/)[\w-]+|lib|hooks)\/(.+)$/;
// An animated icon under components/general/<set>, published as the item `<set>-<file>`.
const ALIASED_ICON = /^@\/components\/general\/([\w-]+)\/([\w-]+)$/;

/** The item a `@/` import of a registry file names, or `undefined` for an import of anything else. */
function itemOf(specifier: string): string | undefined {
  const icon = ALIASED_ICON.exec(specifier);
  return icon ? `${icon[1]}-${icon[2]}` : ALIASED_ITEM.exec(specifier)?.[1];
}

function packageName(specifier: string): string {
  const segments = specifier.split('/');
  return specifier.startsWith('@') ? segments.slice(0, 2).join('/') : segments[0];
}

/** The import prefix of the web editor's modules, which `editor-content` ships. */
const WEB_IMPORT = `@/${WEB_ROOT}/`;

/**
 * Whether `file` is one of the web editor's modules, or their CSS, that `editor-content` ships at {@link WEB_ROOT}. The
 * web's sheets draw their slots and classes in a DOM component, so the engine never reads them, and they import
 * each other.
 */
function isWebFile(file: { target?: string }): boolean {
  return file.target?.startsWith(`~/${WEB_ROOT}/`) ?? false;
}

/** The built item at `path` as text, without the web editor's files, which the engine never reads. */
function engineJson(path: string): string {
  const built = JSON.parse(readFileSync(path, 'utf8')) as Partial<BuiltItem>;
  return JSON.stringify(built.files ? { ...built, files: built.files.filter((file) => !isWebFile(file)) } : built);
}

function withoutRange(dependency: string): string {
  const at = dependency.lastIndexOf('@');
  return at > 0 ? dependency.slice(0, at) : dependency;
}

const STYLES = ['vega', 'nova'] as const;
const REGISTRIES = STYLES.flatMap((style) =>
  ENGINES.map((engine): [`${Engine}-${(typeof STYLES)[number]}`, Engine, (typeof STYLES)[number]] => [
    `${engine}-${style}`,
    engine,
    style,
  ]),
);

/** What each style gives Button: its radius, and that radius step in the theme. */
const BUTTON_SHAPE = {
  vega: { radius: 'rounded-md', step: 'md', scale: 'calc(var(--radius) * 0.8)' },
  nova: { radius: 'rounded-lg', step: 'lg', scale: 'var(--radius)' },
} as const;

describe.each(REGISTRIES)('the built %s registry', (registry, engine, style) => {
  const directory = join(STYLES_PATH, registry);
  const index = JSON.parse(readFileSync(join(directory, 'registry.json'), 'utf8')) as {
    name: string;
    items: { name: string }[];
  };
  const itemNames = index.items.map((item) => item.name);
  const files = readdirSync(directory).filter((file) => file !== 'registry.json');
  const items = files.map((file) => JSON.parse(readFileSync(join(directory, file), 'utf8')) as BuiltItem);
  const item = (name: string): BuiltItem | undefined => items.find((built) => built.name === name);

  it('is named zui and lists every item registry.json declares', () => {
    const declared = (JSON.parse(readFileSync(REGISTRY_PATH, 'utf8')) as { items: { name: string }[] }).items;
    const declaredNames = declared.map((declaredItem) => declaredItem.name).sort();

    expect(index.name).toBe('zui');
    expect([...itemNames].sort()).toEqual(declaredNames);
    expect(files.sort()).toEqual(declaredNames.map((name) => `${name}.json`).sort());
  });

  it("publishes each component's kind and role", () => {
    const { items: declaredItems } = JSON.parse(readFileSync(REGISTRY_PATH, 'utf8')) as { items: BuiltItem[] };
    const expected = declaredItems
      .filter((declared) => declared.type === 'registry:component')
      .map((declared) => [declared.name, declared.categories]);

    expect(expected.map(([name]) => [name, item(name as string)?.categories])).toEqual(expected);
    expect(expected.filter(([, categories]) => categories?.length !== 2)).toEqual([]);
  });

  it("ships theme as a registry:theme item holding the style's background", () => {
    const theme = item('theme');

    expect(theme?.type).toBe('registry:theme');
    expect(JSON.stringify(theme)).toMatch(/--(color-)?background\b/);
  });

  it("holds no slot token, web class or the other engine's package", () => {
    for (const file of files) {
      const json = engineJson(join(directory, file));
      expect({ file, slotToken: json.includes('cn-'), web: json.includes('web:') }).toEqual({
        file,
        slotToken: false,
        web: false,
      });
      expect(readFileSync(join(directory, file), 'utf8')).not.toMatch(OTHER_ENGINE_PACKAGE[engine]);
    }
  });

  it("lands every file through the consumer's aliases, in its own folder", () => {
    const problems = items.flatMap((built) =>
      built.files.flatMap((file) => {
        const expected = aliasTarget(file);
        return file.target !== undefined && file.target === expected
          ? []
          : [`${built.name}: ${file.path} targets ${file.target}, not ${expected}`];
      }),
    );

    expect(problems).toEqual([]);
  });

  it('resolves every @zui dependency to an item of the same registry', () => {
    const dependencies = items.flatMap((built) => built.registryDependencies ?? []);

    expect(dependencies.length).toBeGreaterThan(0);
    for (const dependency of dependencies) {
      expect(dependency).toMatch(/^@zui\//);
      expect(itemNames).toContain(dependency.replace(/^@zui\//, ''));
    }
  });

  it('covers every import of every file with a dependency or another item', () => {
    // An item that ships several files, as use-highlighted-code ships its hook and lib/highlighter, covers their
    // imports of each other, and an import of one of them from another item needs the item that ships it.
    const shippedBy = new Map(
      items.flatMap((built) =>
        built.files.map((file) => [
          `@/${file.path
            .replace(/^registry\//, '')
            .replace(/^ui\//, 'components/ui/')
            .replace(/[.][jt]sx?$/, '')}`,
          built.name,
        ]),
      ),
    );
    for (const built of items) {
      const packages = (built.dependencies ?? []).map(withoutRange);
      for (const file of built.files.filter((builtFile) => !isWebFile(builtFile))) {
        for (const [, specifier] of file.content.matchAll(IMPORT_SPECIFIER)) {
          const item = specifier.startsWith(WEB_IMPORT)
            ? 'editor-content'
            : (shippedBy.get(specifier) ?? itemOf(specifier));
          if (item === built.name) {
            continue;
          } else if (item !== undefined) {
            expect({ file: file.path, needs: `@zui/${item}` }).toEqual({
              file: file.path,
              needs: built.registryDependencies?.find((dependency) => dependency === `@zui/${item}`),
            });
          } else if (!PLATFORM_PACKAGES.has(packageName(specifier))) {
            expect(packages).toContain(packageName(specifier));
          }
        }
      }
    }
  });

  it("pins tailwind-merge to the major of the engine's Tailwind", () => {
    expect(item('utils')?.dependencies).toContain(TAILWIND_MERGE[engine]);
  });

  it("ships the engine's icon as icon.tsx", () => {
    const icon = item('icon');

    expect(icon).toBeDefined();
    const [file] = icon?.files ?? [];
    expect(file.path).toMatch(/\/ui\/icon\.tsx$/);
    expect(file.content).toContain(`from '${engine}'`);
  });

  it('declares the range of the engine the install check ran the icon against', () => {
    expect(item('icon')?.dependencies).toContain(INSTALL_CHECKED_ENGINE[engine]);
  });

  it("gives Button the style's radius step, which the theme's scale derives from --radius", () => {
    const [file] = item('button')?.files ?? [];
    const theme = JSON.stringify(item('theme'));
    const { radius, step, scale } = BUTTON_SHAPE[style];

    expect(file.content).toMatch(new RegExp(`\\b${radius}\\b`));
    expect(theme).toContain(engine === 'nativewind' ? `"${step}":"${scale}"` : `--radius-${step}: ${scale};`);
  });

  it('names no font weight in any file', () => {
    for (const built of items) {
      const engineFiles = built.files.filter((file) => !isWebFile(file));
      expect({ name: built.name, weight: JSON.stringify({ ...built, files: engineFiles }).match(BARE_WEIGHT) }).toEqual(
        {
          name: built.name,
          weight: null,
        },
      );
    }
  });

  it('leaves the theme to setup, so no item depends on it', () => {
    for (const built of items) {
      expect({ name: built.name, theme: built.registryDependencies?.includes('@zui/theme') ?? false }).toEqual({
        name: built.name,
        theme: false,
      });
    }
    expect(item('text')?.registryDependencies).toBeDefined();
    expect(item('button')?.registryDependencies).toBeDefined();
  });

  it('ships fonts.ts as a lib file in the lib alias, like utils', () => {
    const fonts = item('theme')?.files.find((file) => file.path.endsWith('/fonts.ts'));

    expect(fonts).toMatchObject({ type: 'registry:lib', target: '@lib/fonts.ts' });
  });

  it('ships fonts.ts in the theme with the packages it imports', () => {
    const theme = item('theme');
    const fonts = theme?.files.find((file) => file.path.endsWith('/fonts.ts'));

    expect(fonts?.content).toContain('Geist_400Regular');
    expect(theme?.dependencies?.map(withoutRange)).toEqual(
      expect.arrayContaining(['expo-font', '@expo-google-fonts/geist']),
    );
  });

  it('pins every native package an item installs to the SDK the registry is built on', () => {
    const native = items.flatMap((built) =>
      (built.dependencies ?? []).flatMap((dependency) => {
        const name = withoutRange(dependency);
        return name in SDK_VERSIONS ? [{ item: built.name, dependency }] : [];
      }),
    );

    expect(native.length).toBeGreaterThan(0);
    expect(native).toEqual(
      native.map(({ item, dependency }) => ({
        item,
        dependency: `${withoutRange(dependency)}@${SDK_VERSIONS[withoutRange(dependency)]}`,
      })),
    );
  });

  it("installs the chart's d3 types at the versions native-ui compiles it against", () => {
    const { devDependencies } = JSON.parse(readFileSync(join(__dirname, '../../package.json'), 'utf8')) as {
      devDependencies: Record<string, string>;
    };

    expect(item('charts')?.dependencies).toEqual(
      expect.arrayContaining(['@types/d3-scale', '@types/d3-shape'].map((name) => `${name}@${devDependencies[name]}`)),
    );
  });

  it('no item lists devDependencies', () => {
    expect(items.filter((built) => built.devDependencies !== undefined).map((built) => built.name)).toEqual([]);
  });
});

describe.each(STYLES)('the built nativewind-%s registry', (style) => {
  it('holds no oklch colour in its theme', () => {
    expect(readFileSync(join(STYLES_PATH, `nativewind-${style}`, 'theme.json'), 'utf8')).not.toContain('oklch(');
  });

  it('carries no Tailwind 4 class name that Tailwind 3 lacks', () => {
    const directory = join(STYLES_PATH, `nativewind-${style}`);
    for (const file of readdirSync(directory)) {
      expect(engineJson(join(directory, file))).not.toMatch(
        /\b(shadow-xs|shadow-2xs|rounded-xs|outline-hidden|drop-shadow-xs|inset-shadow-[\w-]+|inset-ring-[\w-]+|bg-linear-[\w-]+|field-sizing-[\w-]+|text-shadow-[\w-]+)\b|[\w\]]!(?=[\s'"])/,
      );
    }
  });
});

describe('the built registries of the two styles', () => {
  it('ship the same theme, since Nova and Vega share the neutral colours and the radius scale', () => {
    for (const engine of ENGINES) {
      expect(readFileSync(join(STYLES_PATH, `${engine}-nova`, 'theme.json'), 'utf8')).toBe(
        readFileSync(join(STYLES_PATH, `${engine}-vega`, 'theme.json'), 'utf8'),
      );
    }
  });
});
