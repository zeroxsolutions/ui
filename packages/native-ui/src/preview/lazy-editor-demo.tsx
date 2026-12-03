import { Suspense, lazy, useState, type ComponentType, type ReactNode } from 'react';

import { Text } from '@/components/ui/text';

import type { PreviewStyle } from './preview-url';

/**
 * The editor demo `name` of `style`, which loads `./editor-demos` as it mounts and says so until it arrives. A load
 * that fails throws to the demo's boundary, and the next mount loads again.
 */
function lazyEditorDemo(style: PreviewStyle, name: string): ComponentType {
  const load = (): Promise<{ default: ComponentType }> =>
    import('./editor-demos').then(({ EDITOR_DEMOS }) => ({ default: EDITOR_DEMOS[style][name] }));
  function LazyEditorDemo(): ReactNode {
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
  return LazyEditorDemo;
}

export { lazyEditorDemo };
