import { Children, isValidElement, type ReactNode } from 'react';

import type { NativeEngine } from '@zeroxsolutions/ui/site/types/native-engine';

import { EngineTabsChooser } from './engine-tabs-chooser';

interface EngineTabsItemProps {
  engine: NativeEngine;
  children: ReactNode;
}

/** One engine's part of an `EngineTabs`; it renders only through its `EngineTabs`. */
function EngineTabsItem({ children }: EngineTabsItemProps): ReactNode {
  return children;
}

interface EngineTabsProps {
  /** The engine the page is read under, which a native component page binds; absent on a page whose path holds no engine. */
  engine?: NativeEngine;
  /** One `EngineTabsItem` per engine. */
  children: ReactNode;
  /** The classes of the tabs, or of the one part a page read under an engine shows. */
  className?: string;
}

/**
 * What a step says per engine. On a page read under an engine, only that engine's part; elsewhere, a tab
 * per engine, opened on the engine the reader last read.
 */
function EngineTabs({ engine, children, className }: EngineTabsProps): ReactNode {
  const panels = Children.toArray(children).flatMap((child) =>
    isValidElement<EngineTabsItemProps>(child) && child.type === EngineTabsItem
      ? [{ engine: child.props.engine, content: child.props.children }]
      : [],
  );

  if (!engine) return <EngineTabsChooser panels={panels} className={className} />;
  return (
    <div data-slot="engine-tabs" className={className}>
      {panels.find((panel) => panel.engine === engine)?.content}
    </div>
  );
}

export { EngineTabs, EngineTabsItem };
