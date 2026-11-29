'use client';

import type { ReactNode } from 'react';
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react';
import { Checkbox } from '@/registry/bases/base-ui/ui/checkbox';

/**
 * React node view for a task-list item so its checkbox is the house design
 * system's `Checkbox` (Base UI) instead of a bare `<input>` (see
 * `ui-from-design-system`). `NodeViewWrapper`/`NodeViewContent` are imported as
 * values (used only in the body), and the props are typed **locally** to just
 * the two node-view fields this view reads — so nothing from the hidden engine
 * reaches this file's emitted `.d.ts` (the engine-free build guard). The
 * renderer is wired with a cast in `standard-kit.ts`.
 */
interface TaskListItemProps {
  node: { attrs: { checked: boolean } };
  updateAttributes: (attrs: { checked: boolean }) => void;
  editor: { isEditable: boolean };
}

function TaskListItem({ node, updateAttributes, editor }: TaskListItemProps): ReactNode {
  const checked = node.attrs.checked;
  return (
    <NodeViewWrapper as="li" data-slot="task-list-item" data-type="taskItem" data-checked={checked}>
      <label contentEditable={false}>
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => updateAttributes({ checked: value === true })}
          disabled={!editor.isEditable}
        />
        <span className="sr-only">Done</span>
      </label>
      <NodeViewContent as="div" />
    </NodeViewWrapper>
  );
}

export { TaskListItem };
