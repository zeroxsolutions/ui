import { Fragment, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  REGEXP_ONLY_DIGITS,
  type InputOTPLabelProps,
} from '../../ui/input-otp';

/** How the six characters are grouped: one group of six, or two groups of three. */
type OneTimeCodeInputPattern = '6' | '3-3';

/** The first slot index of each group, and how many slots it holds, for each pattern. */
const ONE_TIME_CODE_INPUT_GROUPS: Record<
  OneTimeCodeInputPattern,
  readonly (readonly [start: number, length: number])[]
> = {
  '6': [[0, 6]],
  '3-3': [
    [0, 3],
    [3, 3],
  ],
};
const ONE_TIME_CODE_INPUT_LENGTH = 6;

type OneTimeCodeInputProps = Omit<
  ComponentProps<typeof InputOTP>,
  'maxLength' | 'pattern' | 'children' | 'containerClassName' | keyof InputOTPLabelProps
> &
  InputOTPLabelProps & {
    /** `6` (the default) draws one group of six slots; `3-3` two groups of three, for a code read off a message. */
    pattern?: OneTimeCodeInputPattern;
    /**
     * What the whole code must match for a change to be taken, as the `pattern` of InputOTP, such as
     * `REGEXP_ONLY_DIGITS_AND_CHARS`; digits when omitted. A change that does not match is refused. Pass
     * `keyboardType` too when the code is not digits, since the field opens the number pad.
     */
    allowedCharacters?: string | RegExp;
  };

/**
 * A six-character one-time code over InputOTP, its slots filling the row's width. One text field sits
 * under the slots and takes every prop not named here: name it with `aria-label`, mark the code invalid
 * with `aria-invalid` (every slot draws destructive), and take the code with `value` and `onChange`.
 * A `testID` goes to the field and names the parts as `<testID>-group-<n>`, `<testID>-separator` and
 * `<testID>-slot-<index>`:
 *
 *   <OneTimeCodeInput aria-label="Verification code" pattern="3-3" value={code} onChange={setCode} />
 */
function OneTimeCodeInput({
  pattern = '6',
  allowedCharacters = REGEXP_ONLY_DIGITS,
  testID,
  ...props
}: OneTimeCodeInputProps): ReactNode {
  const groups = ONE_TIME_CODE_INPUT_GROUPS[pattern];
  const part = (name: string): string | undefined => (testID === undefined ? undefined : `${testID}-${name}`);

  return (
    <InputOTP
      maxLength={ONE_TIME_CODE_INPUT_LENGTH}
      pattern={allowedCharacters}
      containerClassName="w-full gap-2"
      testID={testID}
      {...props}
    >
      {groups.map(([start, length], groupIndex) => (
        <Fragment key={start}>
          {groupIndex > 0 ? <InputOTPSeparator testID={part('separator')} /> : null}
          <InputOTPGroup className="flex-1" testID={part(`group-${groupIndex}`)}>
            {Array.from({ length }, (_, offset) => (
              <OneTimeCodeInputSlot
                key={start + offset}
                index={start + offset}
                testID={part(`slot-${start + offset}`)}
              />
            ))}
          </InputOTPGroup>
        </Fragment>
      ))}
    </InputOTP>
  );
}

/**
 * One character of the code: an InputOTPSlot 48 high, its digit in large semibold text, that shares its
 * group's width with its siblings.
 * OneTimeCodeInput renders these itself.
 */
function OneTimeCodeInputSlot({ className, textClassName, ...props }: ComponentProps<typeof InputOTPSlot>): ReactNode {
  return (
    <InputOTPSlot
      className={cn('cn-one-time-code-input-slot flex-1', className)}
      textClassName={cn('cn-one-time-code-input-slot/text', textClassName)}
      {...props}
    />
  );
}

export { OneTimeCodeInput, OneTimeCodeInputSlot };
export type { OneTimeCodeInputPattern, OneTimeCodeInputProps };
