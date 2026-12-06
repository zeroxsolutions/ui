'use client';

import { useState, type ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/registry/bases/base-ui/ui/field';
import { Input } from '@/registry/bases/base-ui/ui/input';
import { Switch } from '@/registry/bases/base-ui/ui/switch';

/** An account form: a name, an email that reports its error, a notifications switch, and its actions. */
function FieldDemo(): ReactNode {
  const [email, setEmail] = useState('ana@');
  const [updates, setUpdates] = useState(true);
  const invalid = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);

  return (
    <div className="w-full max-w-md">
      <FieldSet>
        <FieldLegend>Account</FieldLegend>
        <FieldDescription>How we reach you about your orders.</FieldDescription>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="field-demo-name">Full name</FieldLabel>
            <Input id="field-demo-name" placeholder="Ana Silva" />
          </Field>
          <Field data-invalid={invalid || undefined}>
            <FieldLabel htmlFor="field-demo-email">Email</FieldLabel>
            <Input
              id="field-demo-email"
              type="email"
              aria-invalid={invalid}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {invalid ? (
              <FieldError>Enter an email such as ana@example.com.</FieldError>
            ) : (
              <FieldDescription>We never share it.</FieldDescription>
            )}
          </Field>
          <FieldSeparator>Notifications</FieldSeparator>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="field-demo-updates">Order updates</FieldLabel>
              <FieldDescription>A message when an order ships.</FieldDescription>
            </FieldContent>
            <Switch id="field-demo-updates" checked={updates} onCheckedChange={setUpdates} />
          </Field>
          <Field orientation="horizontal">
            <Button>Save</Button>
            <Button variant="outline">Cancel</Button>
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
  );
}

export { FieldDemo };
