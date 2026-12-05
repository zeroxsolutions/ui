import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Input } from '@/registry/bases/base-ui/ui/input';
import { Label } from '@/registry/bases/base-ui/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/registry/bases/base-ui/ui/popover';

const DIMENSIONS = [
  { id: 'width', label: 'Width', value: '100%' },
  { id: 'max-width', label: 'Max. width', value: '300px' },
  { id: 'height', label: 'Height', value: '25px' },
  { id: 'max-height', label: 'Max. height', value: 'none' },
] as const;

/** A button that opens four labelled dimension fields for a layer. */
function PopoverDemo(): ReactNode {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Open popover</PopoverTrigger>
      <PopoverContent className="w-80">
        <PopoverHeader>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the dimensions for the layer.</PopoverDescription>
        </PopoverHeader>
        <div className="flex flex-col gap-2">
          {DIMENSIONS.map(({ id, label, value }) => (
            <div key={id} className="grid grid-cols-3 items-center gap-4">
              <Label htmlFor={`popover-demo-${id}`}>{label}</Label>
              <Input id={`popover-demo-${id}`} defaultValue={value} className="col-span-2" />
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { PopoverDemo };
