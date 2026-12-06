import * as React from 'react';

import { Field, FieldError, FieldGroup, FieldLabel } from '@/registry/bases/base-ui/ui/field';
import { cn } from '@/registry/bases/base-ui/lib/utils';

/** A record: arbitrary keys, values usually strings. */
type RecordFieldGroupValue = Record<string, unknown>;

interface RecordFieldGroupContextValue {
  value: RecordFieldGroupValue;
  setField: (name: string, fieldValue: unknown) => void;
  errors: Record<string, string>;
}

const RecordFieldGroupContext = React.createContext<RecordFieldGroupContextValue | null>(null);

function useRecordFieldGroupContext(): RecordFieldGroupContextValue {
  const ctx = React.useContext(RecordFieldGroupContext);
  if (!ctx) {
    throw new Error('RecordFieldGroup parts must be used within <RecordFieldGroup>');
  }
  return ctx;
}

interface RecordFieldGroupFieldContextValue {
  name: string;
  value: unknown;
  setValue: (fieldValue: unknown) => void;
  error: string | undefined;
  controlId: string;
  errorId: string;
}

const RecordFieldGroupFieldContext = React.createContext<RecordFieldGroupFieldContextValue | null>(null);

/**
 * The current field's binding: `value`, `setValue`, `error`, and the ids the
 * label and the error point at. Use it to bind a control that
 * `RecordFieldGroupFieldControl` does not cover (a `Switch`, a tag input).
 * Throws outside a `RecordFieldGroupField`.
 */
function useRecordFieldGroupField(): RecordFieldGroupFieldContextValue {
  const ctx = React.useContext(RecordFieldGroupFieldContext);
  if (!ctx) {
    throw new Error(
      'useRecordFieldGroupField / RecordFieldGroupField parts must be used within <RecordFieldGroupField>',
    );
  }
  return ctx;
}

interface RecordFieldGroupProps extends Omit<React.ComponentProps<typeof FieldGroup>, 'onChange'> {
  /** The record (controlled). */
  value: RecordFieldGroupValue;
  /** Receives the next record whenever a field changes. */
  onValueChange: (value: RecordFieldGroupValue) => void;
  /**
   * Validation messages keyed by field name, computed by the consumer (the
   * component ships no rules). A field with an entry renders it and marks its
   * control invalid.
   */
  errors?: Record<string, string>;
}

/**
 * An upstream `FieldGroup` bound to one record, such as a page's metadata. The
 * root holds the record and its field setters; the consumer composes one
 * `RecordFieldGroupField` per key and owns every label, hint (upstream
 * `FieldDescription`), control and validation rule.
 */
function RecordFieldGroup({ value, onValueChange, errors = {}, ...props }: RecordFieldGroupProps): React.ReactNode {
  const ctx: RecordFieldGroupContextValue = {
    value,
    setField: (name, fieldValue) => onValueChange({ ...value, [name]: fieldValue }),
    errors,
  };
  return (
    <RecordFieldGroupContext.Provider value={ctx}>
      <FieldGroup data-slot="record-field-group" {...props} />
    </RecordFieldGroupContext.Provider>
  );
}

interface RecordFieldGroupFieldProps extends React.ComponentProps<typeof Field> {
  /** The record key this field binds to. */
  name: string;
}

/**
 * One field of a `RecordFieldGroup`, bound to `name`: an upstream `Field`,
 * marked invalid when the root's `errors` hold `name`. It sets its own
 * `data-slot="record-field-group-field"`. `FieldLabel`'s only rule naming the
 * `field` slot (`has-[>[data-slot=field]]`, the checkbox-row pattern) matches
 * a `Field` nested *inside* a label; this family nests the other way
 * (`RecordFieldGroupFieldLabel` is always a descendant of the `Field` it
 * labels, never an ancestor), so that rule can never reach this part.
 */
function RecordFieldGroupField({ name, ...props }: RecordFieldGroupFieldProps): React.ReactNode {
  const ctx = useRecordFieldGroupContext();
  const controlId = React.useId();
  const errorId = React.useId();
  const error = ctx.errors[name];

  const fieldCtx: RecordFieldGroupFieldContextValue = {
    name,
    value: ctx.value[name],
    setValue: (fieldValue) => ctx.setField(name, fieldValue),
    error,
    controlId,
    errorId,
  };

  return (
    <RecordFieldGroupFieldContext.Provider value={fieldCtx}>
      <Field data-slot="record-field-group-field" data-invalid={error ? true : undefined} {...props} />
    </RecordFieldGroupFieldContext.Provider>
  );
}

/**
 * Label for the current field, pointed at its control. It sets its own
 * `data-slot="record-field-group-field-label"`, carrying the `flex-auto` rule
 * `FieldLabel` would otherwise lose when `RecordFieldGroupField`'s `orientation`
 * is `horizontal` or `responsive`.
 */
function RecordFieldGroupFieldLabel({ className, ...props }: React.ComponentProps<typeof FieldLabel>): React.ReactNode {
  const field = useRecordFieldGroupField();
  return (
    <FieldLabel
      data-slot="record-field-group-field-label"
      htmlFor={field.controlId}
      className={cn(
        'group-data-[orientation=horizontal]/field:flex-auto @md/field-group:group-data-[orientation=responsive]/field:flex-auto',
        className,
      )}
      {...props}
    />
  );
}

type RecordFieldGroupFieldControlElementProps = Pick<
  React.ComponentProps<'input'>,
  'id' | 'value' | 'onChange' | 'aria-invalid' | 'aria-describedby'
> & {
  'data-slot'?: string;
};

interface RecordFieldGroupFieldControlProps {
  /**
   * The text control to bind, such as `<Input placeholder="my-skill" />` or
   * `<Textarea />`. It receives the field's `id`, string `value`, `data-slot`
   * and the invalid-state attributes, which replace its own; its own
   * `onChange` still runs, before the field's. For a non-text control use
   * `useRecordFieldGroupField()` instead.
   */
  render: React.ReactElement<RecordFieldGroupFieldControlElementProps>;
}

/**
 * Binds a text control (`Input`, `Textarea`) to the current field's string
 * value, setting its `data-slot="record-field-group-field-control"` in place of
 * the control's own.
 */
function RecordFieldGroupFieldControl({ render }: RecordFieldGroupFieldControlProps): React.ReactNode {
  const field = useRecordFieldGroupField();
  const ownOnChange = render.props.onChange;
  return React.cloneElement(render, {
    id: field.controlId,
    value: (field.value ?? '') as string,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      ownOnChange?.(event);
      field.setValue(event.target.value);
    },
    'aria-invalid': field.error ? true : undefined,
    'aria-describedby': field.error ? field.errorId : undefined,
    'data-slot': 'record-field-group-field-control',
  });
}

/** The current field's message from the root's `errors`; renders nothing while the field is valid. */
function RecordFieldGroupFieldError(props: React.ComponentProps<typeof FieldError>): React.ReactNode {
  const field = useRecordFieldGroupField();
  if (!field.error) return null;
  return (
    <FieldError data-slot="record-field-group-field-error" id={field.errorId} {...props}>
      {field.error}
    </FieldError>
  );
}

export {
  useRecordFieldGroupField,
  RecordFieldGroup,
  RecordFieldGroupField,
  RecordFieldGroupFieldLabel,
  RecordFieldGroupFieldControl,
  RecordFieldGroupFieldError,
};
export type {
  RecordFieldGroupValue,
  RecordFieldGroupProps,
  RecordFieldGroupFieldProps,
  RecordFieldGroupFieldControlProps,
};
