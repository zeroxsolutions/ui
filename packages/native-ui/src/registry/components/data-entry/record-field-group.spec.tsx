import { render, screen, userEvent } from '@testing-library/react-native';
import { Pressable } from 'react-native';
import { FieldDescription } from '../../ui/field';
import { Input } from '../../ui/input';
import { Text } from '../../ui/text';
import {
  RecordFieldGroup,
  RecordFieldGroupField,
  RecordFieldGroupFieldControl,
  RecordFieldGroupFieldError,
  RecordFieldGroupFieldLabel,
  useRecordFieldGroupField,
  type RecordFieldGroupValue,
} from './record-field-group';

/** One name field, as the demo composes it. */
function NameEditor({
  value,
  onValueChange = () => undefined,
  errors,
  control = <Input />,
}: {
  value: RecordFieldGroupValue;
  onValueChange?: (value: RecordFieldGroupValue) => void;
  errors?: Record<string, string>;
  control?: Parameters<typeof RecordFieldGroupFieldControl>[0]['render'];
}) {
  return (
    <RecordFieldGroup value={value} onValueChange={onValueChange} errors={errors}>
      <RecordFieldGroupField name="name">
        <RecordFieldGroupFieldLabel>Name</RecordFieldGroupFieldLabel>
        <RecordFieldGroupFieldControl render={control} />
        <FieldDescription>Lowercase, dash-separated.</FieldDescription>
        <RecordFieldGroupFieldError />
      </RecordFieldGroupField>
    </RecordFieldGroup>
  );
}

describe('RecordFieldGroup', () => {
  it("names the control by its field's label and shows the field's value", async () => {
    await render(<NameEditor value={{ name: 'pdf-toolkit' }} />);

    expect(screen.getByLabelText('Name')).toHaveDisplayValue('pdf-toolkit');
  });

  it('shows a value that is not a string as its text, and a missing one as empty', async () => {
    await render(
      <RecordFieldGroup value={{ version: 2 }} onValueChange={() => undefined}>
        <RecordFieldGroupField name="version">
          <RecordFieldGroupFieldLabel>Version</RecordFieldGroupFieldLabel>
          <RecordFieldGroupFieldControl render={<Input />} />
        </RecordFieldGroupField>
        <RecordFieldGroupField name="license">
          <RecordFieldGroupFieldLabel>License</RecordFieldGroupFieldLabel>
          <RecordFieldGroupFieldControl render={<Input />} />
        </RecordFieldGroupField>
      </RecordFieldGroup>,
    );

    expect(screen.getByLabelText('Version')).toHaveDisplayValue('2');
    expect(screen.getByLabelText('License')).toHaveDisplayValue('');
  });

  it('reports the whole record with the typed field changed', async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    await render(<NameEditor value={{ name: 'a', description: 'keep' }} onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText('Name'), 'b');

    expect(onValueChange).toHaveBeenLastCalledWith({
      name: 'ab',
      description: 'keep',
    });
  });

  it("runs the control's own onChangeText as well as binding the value", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    const onChangeText = jest.fn();
    await render(
      <NameEditor
        value={{ name: 'a' }}
        onValueChange={onValueChange}
        control={<Input onChangeText={onChangeText} />}
      />,
    );

    await user.type(screen.getByLabelText('Name'), 'b');

    expect(onChangeText.mock.calls).toEqual([['ab']]);
    expect(onValueChange.mock.calls).toEqual([[{ name: 'ab' }]]);
  });

  it('shows the error, marks the control invalid and gives it the error as its hint', async () => {
    await render(<NameEditor value={{ name: '' }} errors={{ name: 'Name is required.' }} />);

    expect(screen.getByText('Name is required.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Name')).toHaveProp('aria-invalid', true);
    expect(screen.getByHintText('Name is required.')).toBe(screen.getByLabelText('Name'));
  });

  it("keeps the control's own hint while its field is valid, showing another field's error nowhere", async () => {
    await render(
      <NameEditor
        value={{ name: 'ok' }}
        errors={{ description: 'Required.' }}
        control={<Input accessibilityHint="Lowercase." />}
      />,
    );

    expect(screen.queryByText('Required.')).toBeNull();
    expect(screen.getByLabelText('Name')).not.toHaveProp('aria-invalid', true);
    expect(screen.getByHintText('Lowercase.')).toBe(screen.getByLabelText('Name'));
  });

  it('shows the description the field composes', async () => {
    await render(<NameEditor value={{ name: 'a' }} />);

    expect(screen.getByText('Lowercase, dash-separated.')).toBeOnTheScreen();
  });

  it('binds a control of its own through useRecordFieldGroupField', async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();

    function NetworkSwitch() {
      const field = useRecordFieldGroupField();
      return (
        <Pressable role="switch" aria-checked={field.value === true} onPress={() => field.setValue(!field.value)}>
          <Text>Network</Text>
        </Pressable>
      );
    }

    await render(
      <RecordFieldGroup value={{ network: false, name: 'a' }} onValueChange={onValueChange}>
        <RecordFieldGroupField name="network">
          <NetworkSwitch />
        </RecordFieldGroupField>
      </RecordFieldGroup>,
    );

    await user.press(screen.getByRole('switch', { name: 'Network' }));

    expect(onValueChange.mock.calls).toEqual([[{ network: true, name: 'a' }]]);
  });

  it('throws when a field part is outside a RecordFieldGroupField, or a field outside a RecordFieldGroup', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(<RecordFieldGroupFieldLabel>Name</RecordFieldGroupFieldLabel>)).rejects.toThrow(
      'useRecordFieldGroupField / RecordFieldGroupField parts must be used within <RecordFieldGroupField>',
    );
    await expect(render(<RecordFieldGroupField name="name" />)).rejects.toThrow(
      'RecordFieldGroup parts must be used within <RecordFieldGroup>',
    );
    jest.restoreAllMocks();
  });
});
