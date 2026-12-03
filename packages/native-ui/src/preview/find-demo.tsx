import { Suspense, lazy, useState, type ComponentType, type ReactNode } from 'react';

import { Text } from '@/components/ui/text';

import { demos as lumaDemos } from '@styles/luma/examples';
import { demos as lyraDemos } from '@styles/lyra/examples';
import { demos as maiaDemos } from '@styles/maia/examples';
import { demos as miraDemos } from '@styles/mira/examples';
import { demos as novaDemos } from '@styles/nova/examples';
import { demos as rheaDemos } from '@styles/rhea/examples';
import { demos as seraDemos } from '@styles/sera/examples';
import { demos as vegaDemos, editorDemoNames, selfScrollingDemos } from '@styles/vega/examples';

import type { PreviewStyle } from './preview-url';

/**
 * The editor demo `name` of `style`, which loads `./editor-demos` as it mounts and says so until it arrives. A load
 * that fails throws to the demo's boundary, and the next mount loads again.
 */
function lazyEditorDemo(style: PreviewStyle, name: string): ComponentType {
  const load = (): Promise<{ default: ComponentType }> =>
    import('./editor-demos').then(({ EDITOR_DEMOS }) => ({ default: EDITOR_DEMOS[style][name] }));
  function EditorDemo(): ReactNode {
    // `lazy` keeps a rejected load for good, so each mount takes its own; the Suspense is inside, so this mount
    // commits and keeps it while the load is pending.
    const [Loaded] = useState(() => lazy(load));
    return (
      <Suspense
        fallback={
          <Text role="status" className="text-muted-foreground">
            Loading the demo
          </Text>
        }
      >
        <Loaded />
      </Suspense>
    );
  }
  return EditorDemo;
}

/** `demos` with the editors' demos of `style`. */
function withEditorDemos(
  style: PreviewStyle,
  demos: Readonly<Record<string, ComponentType>>,
): Readonly<Record<string, ComponentType>> {
  const editors = editorDemoNames.map((name): [string, ComponentType] => [name, lazyEditorDemo(style, name)]);
  return { ...demos, ...Object.fromEntries(editors) };
}

/** Each style's demos, which import that style's items through their own `@/`. */
const DEMOS: Readonly<Record<PreviewStyle, Readonly<Record<string, ComponentType>>>> = {
  vega: withEditorDemos('vega', vegaDemos),
  luma: withEditorDemos('luma', lumaDemos),
  lyra: withEditorDemos('lyra', lyraDemos),
  maia: withEditorDemos('maia', maiaDemos),
  mira: withEditorDemos('mira', miraDemos),
  nova: withEditorDemos('nova', novaDemos),
  rhea: withEditorDemos('rhea', rheaDemos),
  sera: withEditorDemos('sera', seraDemos),
};

/**
 * The demo named `name`, drawn in `style`.
 * @param name - a demo's name, such as `button-demo`, as a link carries it
 * @returns the demo, or `undefined` for a name the list lacks, including one every object inherits
 */
function findDemo(style: PreviewStyle, name: string): ComponentType | undefined {
  const demos = DEMOS[style];
  return Object.hasOwn(demos, name) ? demos[name] : undefined;
}

/** The names of the demos every style draws, in the order the list shows them. */
const DEMO_NAMES: readonly string[] = Object.keys(DEMOS.vega);

/** Whether the demo named `name` scrolls itself, so the preview draws it in the whole screen and not in a scroll view. */
function scrollsItself(name: string): boolean {
  return selfScrollingDemos.has(name);
}

export { DEMO_NAMES, findDemo, scrollsItself };
