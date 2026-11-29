import type { ReactNode } from 'react';

/** One lane of a columns block, the same in the editor and in the Viewer. */
function Column({ children }: { children: ReactNode }): ReactNode {
  return (
    <div data-slot="column" className="cn-editor-lane h-full min-w-0 border border-dashed">
      {children}
    </div>
  );
}

/** A lane's blocks, wrapped as the engine wraps a view's content, which the rules in `styles.css` select. */
function ColumnContent({ children }: { children: ReactNode }): ReactNode {
  return (
    <div data-slot="column-content" data-node-view-content="">
      <div data-node-view-content-react="">{children}</div>
    </div>
  );
}

export { Column, ColumnContent };
