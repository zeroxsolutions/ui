'use client';

import { useState, type ReactNode } from 'react';

import { Label } from '@/registry/bases/base-ui/ui/label';
import { RadioGroup, RadioGroupItem } from '@/registry/bases/base-ui/ui/radio-group';

/** A monthly or yearly plan, of which one is selected. */
function RadioGroupDemo(): ReactNode {
  const [plan, setPlan] = useState('monthly');

  return (
    <RadioGroup value={plan} onValueChange={(value) => setPlan(String(value))} aria-label="Plan">
      <div className="flex items-center gap-3">
        <RadioGroupItem id="radio-group-demo-monthly" value="monthly" />
        <Label htmlFor="radio-group-demo-monthly">Monthly</Label>
      </div>
      <div className="flex items-center gap-3">
        <RadioGroupItem id="radio-group-demo-yearly" value="yearly" />
        <Label htmlFor="radio-group-demo-yearly">Yearly</Label>
      </div>
    </RadioGroup>
  );
}

export { RadioGroupDemo };
