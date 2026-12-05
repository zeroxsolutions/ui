import type { ReactNode } from 'react';
import type { ButtonLabelFieldProps } from '../../../document/features/button/index';
import { contextOf, messagesOf, selectBlockOf } from '../kit-context';
import { VariableTextField } from '../../variables/variable-text-field';

/**
 * A button's label in the email editor: a variable text field, so it carries no mark but may hold variables. Its
 * href is set in the link popover the block menu's Link opens.
 */
function EmailButtonLabelField({ value, onValueChange, readOnly, editor }: ButtonLabelFieldProps): ReactNode {
  const messages = messagesOf(editor);
  const context = contextOf(editor)?.context;
  return (
    <span
      data-slot="email-button-label-field"
      className="contents"
      // The field takes the focus without moving the selection; Mod-/ acts on the selected block.
      onFocus={(event) => selectBlockOf(editor, event.currentTarget)}
    >
      <VariableTextField
        value={value}
        onValueChange={onValueChange}
        declarations={() => context?.declarations() ?? []}
        variables={context?.variables}
        label={messages.buttonLabel}
        placeholder={messages.buttonLabel}
        readOnly={readOnly}
        messages={messages}
        className="min-w-16 text-center"
      />
    </span>
  );
}

export { EmailButtonLabelField };
