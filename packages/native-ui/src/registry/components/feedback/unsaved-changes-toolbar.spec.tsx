import { render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, View } from 'react-native';
import {
  UnsavedChangesToolbar,
  UnsavedChangesToolbarActions,
  UnsavedChangesToolbarMessage,
  UnsavedChangesToolbarReset,
  UnsavedChangesToolbarSave,
  type UnsavedChangesToolbarState,
} from './unsaved-changes-toolbar';

type ExampleProps = {
  state?: UnsavedChangesToolbarState;
  message?: string;
  onReset?: () => void;
  onSave?: () => void;
};

function Example({ state, message = 'You have unsaved changes.', onReset, onSave }: ExampleProps) {
  return (
    <UnsavedChangesToolbar state={state} testID="toolbar">
      <UnsavedChangesToolbarMessage>{message}</UnsavedChangesToolbarMessage>
      <UnsavedChangesToolbarActions>
        <UnsavedChangesToolbarReset onPress={onReset}>Reset</UnsavedChangesToolbarReset>
        <UnsavedChangesToolbarSave onPress={onSave}>
          {state === 'saving' ? 'Saving...' : 'Save changes'}
        </UnsavedChangesToolbarSave>
      </UnsavedChangesToolbarActions>
    </UnsavedChangesToolbar>
  );
}

// The name of a hidden spinner's label still reaches the name Testing Library computes, so match the label as a part of it.
const SAVING = /Saving\.\.\./;

let announce: jest.SpyInstance;

beforeEach(() => {
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
});

// React Native's jest mock makes announceForAccessibility one shared mock, so its calls carry over between tests.
const initialPlatform = Platform.OS;

afterEach(() => {
  Platform.OS = initialPlatform;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('UnsavedChangesToolbar', () => {
  it('draws straight into the header a host places it in, where its Save saves', async () => {
    const user = userEvent.setup();
    const onSave = jest.fn();
    await render(
      <View testID="header">
        <Example onSave={onSave} />
      </View>,
    );

    expect(screen.getByTestId('header').children).toEqual([screen.getByTestId('toolbar')]);
    await user.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('is named by its message', async () => {
    await render(<Example message="Could not save." />);

    expect(screen.getByLabelText('Could not save.')).toBe(screen.getByTestId('toolbar'));
  });

  it('keeps a name the caller gives it', async () => {
    await render(
      <UnsavedChangesToolbar accessibilityLabel="Form actions" testID="toolbar">
        <UnsavedChangesToolbarMessage>Could not save.</UnsavedChangesToolbarMessage>
      </UnsavedChangesToolbar>,
    );

    expect(screen.getByLabelText('Form actions')).toBe(screen.getByTestId('toolbar'));
    expect(screen.queryByLabelText('Could not save.')).toBeNull();
  });

  it("names the group with the message's text on iOS, which ignores aria-labelledby", async () => {
    Platform.OS = 'ios';
    const { rerender } = await render(<Example message="Could not save." />);

    expect(screen.getByTestId('toolbar').props.accessibilityLabel).toBe('Could not save.');

    await rerender(<Example message="Saved." />);

    expect(screen.getByTestId('toolbar').props.accessibilityLabel).toBe('Saved.');
  });

  it('leaves the name to aria-labelledby on Android', async () => {
    Platform.OS = 'android';
    await render(<Example message="Could not save." />);

    expect(screen.getByTestId('toolbar').props.accessibilityLabel).toBeUndefined();
  });

  it('does not replace an aria-label the caller gives it on iOS', async () => {
    Platform.OS = 'ios';
    await render(
      <UnsavedChangesToolbar aria-label="Form actions" testID="toolbar">
        <UnsavedChangesToolbarMessage>Could not save.</UnsavedChangesToolbarMessage>
      </UnsavedChangesToolbar>,
    );

    expect(screen.getByTestId('toolbar').props.accessibilityLabel).toBeUndefined();
    expect(screen.getByTestId('toolbar').props['aria-label']).toBe('Form actions');
  });

  it('is a group for a screen reader', async () => {
    await render(<Example />);

    expect(screen.getByTestId('toolbar').props.role).toBe('group');
  });

  it('throws when a part is rendered outside the toolbar', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(<UnsavedChangesToolbarMessage>Hi</UnsavedChangesToolbarMessage>)).rejects.toThrow(
      'UnsavedChangesToolbar parts must be used within <UnsavedChangesToolbar>',
    );
  });
});

describe('UnsavedChangesToolbarReset and UnsavedChangesToolbarSave', () => {
  it('call their handlers when pressed outside saving', async () => {
    const user = userEvent.setup();
    const onReset = jest.fn();
    const onSave = jest.fn();
    await render(<Example onReset={onReset} onSave={onSave} />);

    await user.press(screen.getByRole('button', { name: 'Reset' }));
    await user.press(screen.getByRole('button', { name: 'Save changes' }));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('disable both buttons while saving, so a press does nothing', async () => {
    const user = userEvent.setup();
    const onReset = jest.fn();
    const onSave = jest.fn();
    await render(<Example state="saving" onReset={onReset} onSave={onSave} />);

    await user.press(screen.getByRole('button', { name: 'Reset' }));
    await user.press(screen.getByRole('button', { name: SAVING }));

    expect(onReset).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    expect(screen.getByRole('button', { name: SAVING })).toBeDisabled();
  });

  it('keep Save in the accessibility tree while saving, marked disabled, so a screen reader stays on it', async () => {
    await render(<Example state="saving" />);

    const save = screen.getByRole('button', { name: SAVING });
    expect(save.props.accessibilityState).toMatchObject({ disabled: true });
    expect(save.props.accessible).not.toBe(false);
  });

  it('show a spinner in Save only while saving, hidden from a screen reader', async () => {
    const { rerender } = await render(<Example state="default" />);
    expect(screen.queryByRole('progressbar', { includeHiddenElements: true })).toBeNull();

    await rerender(<Example state="saving" />);

    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByRole('progressbar', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('keep a button disabled that the caller disables outside saving', async () => {
    await render(
      <UnsavedChangesToolbar>
        <UnsavedChangesToolbarReset disabled>Reset</UnsavedChangesToolbarReset>
      </UnsavedChangesToolbar>,
    );

    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
  });
});

describe('UnsavedChangesToolbarMessage', () => {
  it('is a polite live region', async () => {
    await render(<Example />);

    expect(screen.getByText('You have unsaved changes.').props.accessibilityLiveRegion).toBe('polite');
  });

  it.each(['ios', 'android'] as const)('announces its first message when it appears, on %s', async (os) => {
    Platform.OS = os;

    await render(<Example message="You have unsaved changes." />);

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenLastCalledWith('You have unsaved changes.');
  });

  it('announces a changed message on iOS once more, and not a re-render of the same one', async () => {
    Platform.OS = 'ios';
    const { rerender } = await render(<Example message="You have unsaved changes." />);
    announce.mockClear();

    await rerender(<Example message="Could not save." state="error" />);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenLastCalledWith('Could not save.');

    await rerender(<Example message="Could not save." state="error" />);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('leaves the announcing to the live region on Android, so the change is spoken once', async () => {
    Platform.OS = 'android';
    const { rerender } = await render(<Example />);
    announce.mockClear();

    await rerender(<Example message="Could not save." state="error" />);

    expect(announce).not.toHaveBeenCalled();
    expect(screen.getByText('Could not save.').props.accessibilityLiveRegion).toBe('polite');
  });
});
