import type { ReactNode } from 'react';

import { NativeSelect, NativeSelectOption } from '@/registry/bases/base-ui/ui/native-select';

/** A status picked from five options, written as HTML's select is written. */
function NativeSelectDemo(): ReactNode {
  return (
    <NativeSelect aria-label="Status" defaultValue="">
      <NativeSelectOption value="">Select status</NativeSelectOption>
      <NativeSelectOption value="todo">Todo</NativeSelectOption>
      <NativeSelectOption value="in-progress">In Progress</NativeSelectOption>
      <NativeSelectOption value="done">Done</NativeSelectOption>
      <NativeSelectOption value="cancelled">Cancelled</NativeSelectOption>
    </NativeSelect>
  );
}

export { NativeSelectDemo };
