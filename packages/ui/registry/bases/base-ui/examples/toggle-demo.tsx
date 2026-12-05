'use client';

import { Bold, Italic } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Toggle } from '@/registry/bases/base-ui/ui/toggle';

/** A pressed bold toggle, an outlined italic toggle and a small labelled one, each holding its own state. */
function ToggleDemo(): ReactNode {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [starred, setStarred] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle pressed={bold} onPressedChange={setBold} aria-label="Bold">
        <Bold />
      </Toggle>
      <Toggle variant="outline" pressed={italic} onPressedChange={setItalic} aria-label="Italic">
        <Italic />
      </Toggle>
      <Toggle size="sm" variant="outline" pressed={starred} onPressedChange={setStarred}>
        Starred
      </Toggle>
    </div>
  );
}

export { ToggleDemo };
