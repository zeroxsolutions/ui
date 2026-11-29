'use client';

import { useMemo, type ReactNode } from 'react';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { TriggerMenu } from './trigger-menu';
import { validateTriggerRegistry, type TriggerToken } from '@zeroxsolutions/editor-core/composer/index';

interface TriggerLayerProps {
  editor: IEditor;
  triggers: readonly TriggerToken[];
}

/**
 * One `TriggerMenu` per registered pill-bearing token. It throws on a registry whose tokens collide on a character
 * or a kind, rather than letting one trigger shadow another. Insertion tokens (`:emoji:`) open no pill menu, so it
 * mounts none for them.
 */
function TriggerLayer({ editor, triggers }: TriggerLayerProps): ReactNode {
  const pillTokens = useMemo(() => {
    validateTriggerRegistry(triggers);
    return triggers.filter((token) => token.archetype !== 'insertion');
  }, [triggers]);

  return (
    <>
      {pillTokens.map((token) => (
        <TriggerMenu key={token.kind} editor={editor} token={token} />
      ))}
    </>
  );
}

export { TriggerLayer };
export type { TriggerLayerProps };
