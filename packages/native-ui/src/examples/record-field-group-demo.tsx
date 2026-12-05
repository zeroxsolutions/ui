import { useState, type ReactNode } from 'react';

import {
  RecordFieldGroup,
  RecordFieldGroupField,
  RecordFieldGroupFieldControl,
  RecordFieldGroupFieldError,
  RecordFieldGroupFieldLabel,
  type RecordFieldGroupValue,
} from '@/components/data-entry/record-field-group';
import { FieldDescription } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

/** A skill's metadata: a name and its one-line description, each bound to an Input. */
function RecordFieldGroupDemo(): ReactNode {
  const [value, setValue] = useState<RecordFieldGroupValue>({
    name: 'pdf-toolkit',
    description: 'Fill and flatten PDF forms.',
  });

  return (
    <RecordFieldGroup value={value} onValueChange={setValue} className="w-full max-w-sm">
      <RecordFieldGroupField name="name">
        <RecordFieldGroupFieldLabel>Name</RecordFieldGroupFieldLabel>
        <RecordFieldGroupFieldControl render={<Input aria-label="Name" placeholder="my-skill" />} />
        <FieldDescription>Lowercase, dash-separated.</FieldDescription>
        <RecordFieldGroupFieldError />
      </RecordFieldGroupField>
      <RecordFieldGroupField name="description">
        <RecordFieldGroupFieldLabel>Description</RecordFieldGroupFieldLabel>
        <RecordFieldGroupFieldControl render={<Input aria-label="Description" />} />
        <RecordFieldGroupFieldError />
      </RecordFieldGroupField>
    </RecordFieldGroup>
  );
}

export { RecordFieldGroupDemo };
