import {
  cloneElement,
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { TextInputProps } from 'react-native';
import { Field, FieldError, FieldGroup, FieldLabel, type FieldLabelProps } from '../../ui/field';

/** A record: arbitrary keys, values usually strings. */
type RecordFieldGroupValue = Record<string, unknown>;

interface RecordFieldGroupContextValue {
  value: RecordFieldGroupValue;
  setField: (name: string, fieldValue: unknown) => void;
  errors: Record<string, string>;
}

const RecordFieldGroupContext = createContext<RecordFieldGroupContextValue | null>(null);

function useRecordFieldGroupContext(): RecordFieldGroupContextValue {
  const context = useContext(RecordFieldGroupContext);
  if (!context) throw new Error('RecordFieldGroup parts must be used within <RecordFieldGroup>');
  return context;
}

interface RecordFieldGroupFieldContextValue {
  /** The record key the field binds to. */
  name: string;
  /** The key's value, as the record holds it. */
  value: unknown;
  /** Reports the record with this key set to `fieldValue`. */
  setValue: (fieldValue: unknown) => void;
  /** The field's message from the root's `errors`, or `undefined` while it is valid. */
  error: string | undefined;
  /** The label's `nativeID`, which a control names in `aria-labelledby` to take the label's text as its name. */
  labelId: string;
}

const RecordFieldGroupFieldContext = createContext<RecordFieldGroupFieldContextValue | null>(null);

/**
 * The current field's binding: `value`, `setValue`, `error`, and the `labelId` its label carries. Use it to bind
 * a control that `RecordFieldGroupFieldControl` does not cover (a Switch, a tag input). Throws outside a
 * `RecordFieldGroupField`.
 */
function useRecordFieldGroupField(): RecordFieldGroupFieldContextValue {
  const context = useContext(RecordFieldGroupFieldContext);
  if (!context) {
    throw new Error(
      'useRecordFieldGroupField / RecordFieldGroupField parts must be used within <RecordFieldGroupField>',
    );
  }
  return context;
}

type RecordFieldGroupProps = ComponentProps<typeof FieldGroup> & {
  /** The record (controlled). */
  value: RecordFieldGroupValue;
  /** Receives the next record whenever a field changes. */
  onValueChange: (value: RecordFieldGroupValue) => void;
  /**
   * Validation messages keyed by field name, computed by the caller (the component ships no rules). A field
   * with an entry shows it and marks its control invalid.
   */
  errors?: Record<string, string>;
};

/**
 * A FieldGroup bound to one record, such as a page's metadata. The root holds the record and its field
 * setters; the caller composes one `RecordFieldGroupField` per key and owns every label, hint
 * (`FieldDescription`), control and validation rule.
 */
function RecordFieldGroup({ value, onValueChange, errors = {}, ...props }: RecordFieldGroupProps): ReactNode {
  const context: RecordFieldGroupContextValue = {
    value,
    setField: (name, fieldValue) => onValueChange({ ...value, [name]: fieldValue }),
    errors,
  };
  return (
    <RecordFieldGroupContext.Provider value={context}>
      <FieldGroup {...props} />
    </RecordFieldGroupContext.Provider>
  );
}

type RecordFieldGroupFieldProps = ComponentProps<typeof Field> & {
  /** The record key this field binds to. */
  name: string;
};

/** One field of a `RecordFieldGroup`, bound to `name`: a Field, invalid while the root's `errors` hold `name`. */
function RecordFieldGroupField({ name, ...props }: RecordFieldGroupFieldProps): ReactNode {
  const group = useRecordFieldGroupContext();
  const labelId = useId();
  const error = group.errors[name];

  const field: RecordFieldGroupFieldContextValue = {
    name,
    value: group.value[name],
    setValue: (fieldValue) => group.setField(name, fieldValue),
    error,
    labelId,
  };

  return (
    <RecordFieldGroupFieldContext.Provider value={field}>
      <Field invalid={Boolean(error)} {...props} />
    </RecordFieldGroupFieldContext.Provider>
  );
}

type RecordFieldGroupFieldLabelProps = Omit<FieldLabelProps, 'nativeID'>;

/** Label for the current field, whose text the field's control is named by. */
function RecordFieldGroupFieldLabel(props: RecordFieldGroupFieldLabelProps): ReactNode {
  const field = useRecordFieldGroupField();
  return <FieldLabel nativeID={field.labelId} {...props} />;
}

type RecordFieldGroupFieldControlElementProps = Pick<
  TextInputProps,
  'value' | 'onChangeText' | 'aria-labelledby' | 'accessibilityHint'
> & {
  'aria-invalid'?: boolean;
};

interface RecordFieldGroupFieldControlProps {
  /**
   * The text control to bind, such as `<Input placeholder="my-skill" />` or `<Textarea />`. It receives the
   * field's value as a string, `aria-labelledby` naming the label, and `aria-invalid`, which replace its own;
   * while the field is invalid the error replaces its `accessibilityHint`. Its own `onChangeText` still runs,
   * before the field's. For a non-text control use `useRecordFieldGroupField()` instead.
   */
  render: ReactElement<RecordFieldGroupFieldControlElementProps>;
}

/** Binds a text control (Input, Textarea) to the current field's value, shown as a string. */
function RecordFieldGroupFieldControl({ render }: RecordFieldGroupFieldControlProps): ReactNode {
  const field = useRecordFieldGroupField();
  const { onChangeText: ownOnChangeText, accessibilityHint: ownHint } = render.props;
  return cloneElement(render, {
    value: field.value === undefined || field.value === null ? '' : String(field.value),
    onChangeText: (text: string) => {
      ownOnChangeText?.(text);
      field.setValue(text);
    },
    'aria-invalid': field.error ? true : undefined,
    // Android reads the label through it; iOS reads only the control's own `aria-label`.
    'aria-labelledby': field.labelId,
    // React Native announces no `aria-invalid`, so the error reaches a screen reader as the control's hint.
    accessibilityHint: field.error || ownHint,
  });
}

/** The current field's message from the root's `errors`; draws nothing while the field is valid. */
function RecordFieldGroupFieldError(props: ComponentProps<typeof FieldError>): ReactNode {
  const field = useRecordFieldGroupField();
  if (!field.error) return null;
  return <FieldError {...props}>{field.error}</FieldError>;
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
  RecordFieldGroupFieldLabelProps,
  RecordFieldGroupFieldControlProps,
};
