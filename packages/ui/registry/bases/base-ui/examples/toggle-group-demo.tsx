'use client';

import { useState, type ReactNode } from 'react';

import { ToggleGroup, ToggleGroupItem } from '@/registry/bases/base-ui/ui/toggle-group';

/** Left, center and right joined into one outlined bar, of which one is pressed. */
function ToggleGroupDemo(): ReactNode {
  const [align, setAlign] = useState<string[]>(['left']);

  return (
    <ToggleGroup value={align} onValueChange={setAlign} variant="outline" spacing={0} aria-label="Text alignment">
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="center">Center</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
    </ToggleGroup>
  );
}

export { ToggleGroupDemo };
