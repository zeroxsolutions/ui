import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type ComponentProps, type ComponentRef } from 'react';
import { View } from 'react-native';
import { Button } from '../../ui/button';
import { Separator } from '../../ui/separator';
import { Text } from '../../ui/text';
import { FloatingToolbar } from './floating-toolbar';

function Example() {
  return (
    <FloatingToolbar testID="toolbar" aria-label="Text formatting">
      <Button variant="ghost" size="icon-sm" aria-label="Bold">
        <Text>B</Text>
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Italic">
        <Text>I</Text>
      </Button>
    </FloatingToolbar>
  );
}

describe('FloatingToolbar', () => {
  it('is a toolbar named by its aria-label, holding the tools the caller composes', async () => {
    await render(<Example />);

    // A container stays out of the accessibility tree's leaves, so its buttons stay reachable; Testing Library
    // finds by role only a leaf, so the role and name are read off the view.
    const toolbar = screen.getByTestId('toolbar');
    expect(toolbar.props.role).toBe('toolbar');
    expect(toolbar.props['aria-label']).toBe('Text formatting');
    expect(screen.getByRole('button', { name: 'Bold' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Italic' })).toBeOnTheScreen();
  });

  it('forwards the props it was not asked for', async () => {
    await render(<FloatingToolbar testID="toolbar" accessibilityHint="Formats the selection" />);

    expect(screen.getByTestId('toolbar').props.accessibilityHint).toBe('Formats the selection');
  });
});

describe("FloatingToolbar's keys", () => {
  type Tool = ComponentRef<typeof View>;

  /** Draws Bold, a rule, a disabled Strike and Italic, and answers each tool's ref, its `focus` watched. */
  async function renderTools(props: ComponentProps<typeof FloatingToolbar> = {}) {
    const refs = { bold: createRef<Tool>(), strike: createRef<Tool>(), italic: createRef<Tool>() };
    await render(
      <FloatingToolbar testID="toolbar" aria-label="Text formatting" {...props}>
        <Button ref={refs.bold} aria-label="Bold" />
        <Separator orientation="vertical" />
        <Button ref={refs.strike} aria-label="Strike" disabled />
        <Button ref={refs.italic} aria-label="Italic" />
      </FloatingToolbar>,
    );
    const watched = (ref: typeof refs.bold) => {
      if (!ref.current) throw new Error('the tool has no ref');
      // React Native's mock gives every view one shared `focus`.
      const focus = jest.fn();
      ref.current.focus = focus;
      return focus;
    };
    return { bold: watched(refs.bold), strike: watched(refs.strike), italic: watched(refs.italic) };
  }

  const press = (key: string, event: object = {}) =>
    fireEvent(screen.getByTestId('toolbar'), 'keyDown', {
      nativeEvent: { key, ...event },
      isDefaultPrevented: () => false,
      preventDefault: () => undefined,
    });

  it('move the focus between its tools, past a rule and a disabled tool', async () => {
    const focus = await renderTools();
    await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'focus', {});

    await press('ArrowRight');
    expect(focus.italic).toHaveBeenCalledTimes(1);
    await press('ArrowRight');
    expect(focus.bold).toHaveBeenCalledTimes(1);
    await press('End');
    expect(focus.italic).toHaveBeenCalledTimes(2);
    await press('Home');
    expect(focus.bold).toHaveBeenCalledTimes(2);
    expect(focus.strike).not.toHaveBeenCalled();
  });

  it('leave a key pressed with a modifier alone', async () => {
    const focus = await renderTools();

    await press('ArrowRight', { ctrlKey: true });

    expect(focus.italic).not.toHaveBeenCalled();
  });

  it("leave a key the host's handler takes alone", async () => {
    let prevented = false;
    const focus = await renderTools({ onKeyDown: (event) => event.preventDefault() });

    await fireEvent(screen.getByTestId('toolbar'), 'keyDown', {
      nativeEvent: { key: 'ArrowRight' },
      isDefaultPrevented: () => prevented,
      preventDefault: () => {
        prevented = true;
      },
    });

    expect(focus.italic).not.toHaveBeenCalled();
  });

  it("run the host's own focus handler on a tool", async () => {
    const onFocus = jest.fn();
    await render(
      <FloatingToolbar aria-label="Text formatting">
        <Button aria-label="Bold" onFocus={onFocus} />
      </FloatingToolbar>,
    );

    await fireEvent(screen.getByRole('button', { name: 'Bold' }), 'focus', {});

    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});
