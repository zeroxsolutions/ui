import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { FieldDescription } from '@/registry/bases/base-ui/ui/field';
import { Input } from '@/registry/bases/base-ui/ui/input';

import {
  RecordFieldGroup,
  RecordFieldGroupField,
  RecordFieldGroupFieldControl,
  RecordFieldGroupFieldError,
  RecordFieldGroupFieldLabel,
  useRecordFieldGroupField,
  type RecordFieldGroupValue,
} from './record-field-group';

function NameEditor({
  value,
  onValueChange = () => {},
  errors,
}: {
  value: RecordFieldGroupValue;
  onValueChange?: (value: RecordFieldGroupValue) => void;
  errors?: Record<string, string>;
}) {
  return (
    <RecordFieldGroup value={value} onValueChange={onValueChange} errors={errors}>
      <RecordFieldGroupField name="name">
        <RecordFieldGroupFieldLabel>Name</RecordFieldGroupFieldLabel>
        <RecordFieldGroupFieldControl render={<Input />} />
        <FieldDescription>Lowercase, dash-separated.</FieldDescription>
        <RecordFieldGroupFieldError />
      </RecordFieldGroupField>
    </RecordFieldGroup>
  );
}

describe('RecordFieldGroup', () => {
  it('associates the label with the control and reflects the value', async () => {
    await render(<NameEditor value={{ name: 'pdf-toolkit' }} />);
    await expect.element(page.getByLabelText('Name')).toHaveValue('pdf-toolkit');
  });

  it('shows the description the field composes', async () => {
    await render(<NameEditor value={{ name: 'a' }} />);
    await expect.element(page.getByText('Lowercase, dash-separated.')).toBeVisible();
  });

  it('reports the next record, keeping its other keys, as a field is typed in', async () => {
    const onValueChange = vi.fn();
    await render(<NameEditor value={{ name: 'a', description: 'keep' }} onValueChange={onValueChange} />);
    await userEvent.type(page.getByLabelText('Name'), 'b');
    expect(onValueChange).toHaveBeenCalledWith({
      name: 'ab',
      description: 'keep',
    });
  });

  it("calls the control's own onChange as well as binding the value", async () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    await render(
      <RecordFieldGroup value={{ name: 'a' }} onValueChange={onValueChange}>
        <RecordFieldGroupField name="name">
          <RecordFieldGroupFieldLabel>Name</RecordFieldGroupFieldLabel>
          <RecordFieldGroupFieldControl render={<Input onChange={onChange} />} />
        </RecordFieldGroupField>
      </RecordFieldGroup>,
    );
    await userEvent.type(page.getByLabelText('Name'), 'b');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith({ name: 'ab' });
  });

  it('shows the consumer error and wires invalid-state a11y', async () => {
    await render(<NameEditor value={{ name: '' }} errors={{ name: 'Name is required.' }} />);
    const input = page.getByLabelText('Name');
    await expect.element(page.getByRole('alert')).toHaveTextContent('Name is required.');
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
    await expect.element(input).toHaveAccessibleDescription(expect.stringContaining('Name is required.'));
  });

  it('renders no error region when the field is valid', async () => {
    await render(<NameEditor value={{ name: 'ok' }} />);
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    await expect.element(page.getByLabelText('Name')).not.toHaveAttribute('aria-invalid');
  });

  it('exposes the field binding via useRecordFieldGroupField for custom controls', async () => {
    const onValueChange = vi.fn();

    function ToggleField() {
      const field = useRecordFieldGroupField();
      return (
        <button type="button" onClick={() => field.setValue(!field.value)}>
          {field.value ? 'on' : 'off'}
        </button>
      );
    }

    await render(
      <RecordFieldGroup value={{ network: false }} onValueChange={onValueChange}>
        <RecordFieldGroupField name="network">
          <ToggleField />
        </RecordFieldGroupField>
      </RecordFieldGroup>,
    );

    await userEvent.click(page.getByRole('button', { name: 'off' }));
    expect(onValueChange).toHaveBeenCalledWith({ network: true });
  });
});
