'use client';

import { useId, useMemo, useRef, type ReactNode } from 'react';
import { Field, FieldLabel } from '@/registry/bases/base-ui/ui/field';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import {
  CardBlock,
  DEFAULT_CARD_WORDS,
  type CardAddressProps,
  type CardFields,
  type CardParts,
  type CardTextProps,
} from '../../document/features/card/card';
import { DEFAULT_PROFILE_MESSAGES } from '../messages';
import { VariableTextField } from '../variables/variable-text-field';
import { EmailAddressPopover, emailImageVariable } from './email-address-popover';
import { emailBlockText, type EmailBlockViewProps } from './email-block';
import { EmailInlineField } from './email-inline-field';
import { contextOf } from './kit-context';
import type { BlockPlace } from '../../document/uploads/use-block-upload';
import { useEmailImageUpload } from './email-uploads';

/**
 * The card's controls in an email editor: fields that hold variables, and the email's address popover, which a native
 * host is asked to edit at `place`.
 */
function emailCardParts(editor: IEditor | null, place: BlockPlace | null, readOnly: boolean): CardParts {
  return {
    Text: function EmailCardText({ label, value, placeholder, className, onValueChange }: CardTextProps) {
      return (
        <EmailInlineField
          data-slot="email-card-text"
          editor={editor}
          label={label}
          value={value}
          placeholder={placeholder}
          readOnly={readOnly}
          onValueChange={onValueChange}
          className={className}
        />
      );
    },
    Address: function EmailCardAddress({
      kind,
      label,
      value,
      trigger,
      tooltip,
      onApply,
      alt,
      upload,
    }: CardAddressProps) {
      const altId = useId();
      if (!editor) return null;
      const context = contextOf(editor)?.context;
      return (
        <EmailAddressPopover
          data-slot="email-card-address"
          editor={editor}
          hostField={{ place, slot: kind === 'image' ? 'image' : 'buttonHref' }}
          kind={kind}
          secure
          label={label}
          value={value}
          trigger={trigger}
          tooltip={tooltip}
          onApply={onApply}
          onRemove={kind === 'link' && value !== '' ? () => onApply('') : undefined}
          upload={upload}
        >
          {alt && (
            <Field>
              <FieldLabel id={altId}>{alt.label}</FieldLabel>
              <VariableTextField
                value={alt.value}
                onValueChange={alt.onValueChange}
                declarations={() => context?.declarations() ?? []}
                variables={context?.variables}
                label={alt.label}
                readOnly={readOnly}
                messages={context?.messages() ?? DEFAULT_PROFILE_MESSAGES}
                className="cn-input h-auto min-h-8"
              />
            </Field>
          )}
        </EmailAddressPopover>
      );
    },
  };
}

/**
 * A hero or a card in the email editor, drawn by the Document Editor's card view as the email draws it: the image,
 * the heading, the text and the button written in place, the image and the button's link in a popover.
 */
function EmailCard({
  variant,
  block,
  values,
  body,
  editable,
  editor,
  place,
  words,
  messages,
  update,
}: EmailBlockViewProps & { variant: 'hero' | 'card' }): ReactNode {
  const live = editor !== null && editable;
  // A hero's and a card's image loads over https only, as the image block's does.
  const imageUpload = useEmailImageUpload(editor, place, 'image', true, (_attrs, url) => ({
    image: url,
  }));
  const label = (name: string) => words.field(name, block.fields.find((field) => field.name === name)?.label ?? name);
  // The parts are components, so they are built once per editor; the place they ask a host at is read when asked.
  const placed = useRef(place);
  placed.current = place;
  const hostPlace = useMemo<BlockPlace | null>(
    () => (editor ? { editor, getPos: () => placed.current?.getPos() } : null),
    [editor],
  );
  const parts = useMemo(() => emailCardParts(editor, hostPlace, !editable), [editor, hostPlace, editable]);
  const fields: CardFields = {
    image: emailBlockText(values, 'image'),
    alt: emailBlockText(values, 'alt'),
    heading: emailBlockText(values, 'heading'),
    buttonLabel: emailBlockText(values, 'buttonLabel'),
    buttonHref: emailBlockText(values, 'buttonHref'),
  };
  return (
    <div data-slot="email-card" className="contents">
      <CardBlock
        fields={fields}
        body={body}
        editable={live}
        update={update}
        imageUpload={imageUpload}
        parts={parts}
        variant={variant}
        align={values.align === 'center' ? 'center' : 'left'}
        buttonVariant="default"
        headingAs={variant === 'hero' ? 'h1' : 'h2'}
        imageStandIn={(address) => emailImageVariable(editor, address)}
        // The popover writes only an address the email can send, and the email draws the button whenever both are set.
        drawsButton={() => true}
        words={{
          ...DEFAULT_CARD_WORDS,
          image: label('image'),
          imagePlaceholder: messages.imagePlaceholder,
          alt: label('alt'),
          heading: label('heading'),
          buttonLabel: messages.buttonPlaceholder,
          buttonHref: label('buttonHref'),
        }}
      />
    </div>
  );
}

export { EmailCard };
