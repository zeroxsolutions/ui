'use client';

import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { Button } from '@/registry/bases/base-ui/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/registry/bases/base-ui/ui/field';
import { Input } from '@/registry/bases/base-ui/ui/input';
import { Textarea } from '@/registry/bases/base-ui/ui/textarea';

/** What the bug report form holds. */
interface FormDemoValues {
  title: string;
  description: string;
}

/**
 * A bug report form built from Field, Input, Textarea and Button, bound with react-hook-form, which reports each
 * field's error and shows the values it submitted.
 */
function FormDemo(): ReactNode {
  const form = useForm<FormDemoValues>({ defaultValues: { title: '', description: '' } });
  const [submitted, setSubmitted] = useState<FormDemoValues | null>(null);

  return (
    <form className="flex w-full max-w-md flex-col gap-6" onSubmit={form.handleSubmit(setSubmitted)}>
      <FieldGroup>
        <Controller
          name="title"
          control={form.control}
          rules={{
            minLength: { value: 5, message: 'Bug title must be at least 5 characters.' },
            maxLength: { value: 32, message: 'Bug title must be at most 32 characters.' },
            required: 'Bug title must be at least 5 characters.',
          }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="form-demo-title">Bug Title</FieldLabel>
              <Input
                {...field}
                id="form-demo-title"
                aria-invalid={fieldState.invalid}
                placeholder="Login button not working on mobile"
                autoComplete="off"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="description"
          control={form.control}
          rules={{
            minLength: { value: 20, message: 'Description must be at least 20 characters.' },
            maxLength: { value: 100, message: 'Description must be at most 100 characters.' },
            required: 'Description must be at least 20 characters.',
          }}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="form-demo-description">Description</FieldLabel>
              <Textarea
                {...field}
                id="form-demo-description"
                aria-invalid={fieldState.invalid}
                placeholder="I'm having an issue with the login button on mobile."
              />
              <FieldDescription>{`${field.value.length}/100 characters`}</FieldDescription>
              <FieldDescription>
                Include steps to reproduce, expected behavior, and what actually happened.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      <Field orientation="horizontal">
        <Button type="button" variant="outline" onClick={() => form.reset()}>
          Reset
        </Button>
        <Button type="submit">Submit</Button>
      </Field>
      {submitted && (
        <p className="text-muted-foreground text-sm" role="status">
          Submitted: {submitted.title}
        </p>
      )}
    </form>
  );
}

export { FormDemo };
