import { useState, type ComponentPropsWithRef, type ReactNode } from 'react';
import { TextInput } from 'react-native';
import { cn } from '../lib/utils';

// A `cn-<slot>` token stands for that slot's view classes and `cn-<slot>/text` for its text
// classes, and `@focused`, `@invalid` and `@disabled` for the classes behind those states; the registry build
// replaces each with the classes translated for the target engine.

type InputProps = ComponentPropsWithRef<typeof TextInput> & {
  /**
   * Draws the destructive border. React Native does not announce it, so carry the error in
   * `accessibilityHint` or in a Text the user can reach.
   */
  'aria-invalid'?: boolean;
};

/**
 * A single-line text field. It takes the focus border while it holds focus and the destructive
 * border while `aria-invalid`, and `editable={false}` dims it, tints it where the style does, and
 * announces it disabled. Name it with `aria-label`, which both platforms read; Android also reads a Label's nativeID through
 * `aria-labelledby`. Uniwind draws the placeholder through `placeholderTextColorClassName`, which takes an `accent-` class.
 */
function Input({ className, editable, onFocus, onBlur, 'aria-invalid': invalid, ...props }: InputProps): ReactNode {
  const [focused, setFocused] = useState(false);
  const disabled = editable === false;

  return (
    <TextInput
      className={cn(
        'cn-input cn-input/text text-foreground',
        focused && 'cn-input@focused',
        invalid && 'cn-input@invalid',
        disabled && 'opacity-50 cn-input@disabled',
        className,
      )}
      placeholderTextColorClassName="accent-muted-foreground"
      editable={editable}
      aria-invalid={invalid}
      aria-disabled={disabled || undefined}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      {...props}
    />
  );
}

export { Input };
export type { InputProps };
