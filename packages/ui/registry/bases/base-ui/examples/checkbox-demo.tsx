'use client';

import { useState, type ReactNode } from 'react';

import { Checkbox } from '@/registry/bases/base-ui/ui/checkbox';
import { Label } from '@/registry/bases/base-ui/ui/label';

/** A checked box, an unchecked one and one marked invalid, each beside its label. */
function CheckboxDemo(): ReactNode {
  const [accepted, setAccepted] = useState(true);
  const [news, setNews] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Checkbox id="checkbox-demo-terms" checked={accepted} onCheckedChange={setAccepted} />
        <Label htmlFor="checkbox-demo-terms">Accept the terms</Label>
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="checkbox-demo-news" checked={news} onCheckedChange={setNews} />
        <Label htmlFor="checkbox-demo-news">Send me news</Label>
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="checkbox-demo-age" aria-invalid />
        <Label htmlFor="checkbox-demo-age">Confirm your age</Label>
      </div>
    </div>
  );
}

export { CheckboxDemo };
