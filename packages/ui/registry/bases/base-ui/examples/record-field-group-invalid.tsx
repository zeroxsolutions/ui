'use client';

import { useState, type ReactNode } from 'react';

import {
  RecordFieldGroup,
  RecordFieldGroupField,
  RecordFieldGroupFieldControl,
  RecordFieldGroupFieldError,
  RecordFieldGroupFieldLabel,
  type RecordFieldGroupValue,
} from '@/registry/bases/base-ui/components/data-entry/record-field-group';
import { FieldDescription } from '@/registry/bases/base-ui/ui/field';
import { Input } from '@/registry/bases/base-ui/ui/input';

/** A skill's metadata with its name left blank, so the name field's data-invalid and its RecordFieldGroupFieldError both show; typing a name clears it. */
function RecordFieldGroupInvalidDemo(): ReactNode {
  const [value, setValue] = useState<RecordFieldGroupValue>({
    name: '',
    description: 'Fill and flatten PDF forms.',
  });

  return (
    <RecordFieldGroup
      value={value}
      onValueChange={setValue}
      errors={value.name ? {} : { name: 'A name is required.' }}
      className="w-full max-w-sm"
    >
      <RecordFieldGroupField name="name">
        <RecordFieldGroupFieldLabel>Name</RecordFieldGroupFieldLabel>
        <RecordFieldGroupFieldControl render={<Input placeholder="my-skill" />} />
        <FieldDescription>Lowercase, dash-separated.</FieldDescription>
        <RecordFieldGroupFieldError />
      </RecordFieldGroupField>
      <RecordFieldGroupField name="description">
        <RecordFieldGroupFieldLabel>Description</RecordFieldGroupFieldLabel>
        <RecordFieldGroupFieldControl render={<Input />} />
        <RecordFieldGroupFieldError />
      </RecordFieldGroupField>
    </RecordFieldGroup>
  );
}

export { RecordFieldGroupInvalidDemo };
