import { render, screen } from '@testing-library/react-native';
import { type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from '../../ui/button';
import { FloatingToolbar } from './floating-toolbar';

/** Stands in for a tool that is a menu's root, and records the props the toolbar hands it. */
function Probe({ seen, children, ...props }: { seen: jest.Mock; children?: ReactNode }): ReactNode {
  seen(props);
  return <View>{children}</View>;
}

describe('FloatingToolbar', () => {
  it('is a group named by its aria-label, holding the tools the caller composes', async () => {
    await render(
      <FloatingToolbar testID="toolbar" aria-label="Text formatting">
        <Button aria-label="Bold" />
        <Button aria-label="Italic" />
      </FloatingToolbar>,
    );

    // A container stays out of the accessibility tree's leaves, so its buttons stay reachable; Testing Library
    // finds by role only a leaf, so the role and name are read off the view.
    const toolbar = screen.getByTestId('toolbar');
    expect(toolbar.props.role).toBe('group');
    expect(toolbar.props['aria-label']).toBe('Text formatting');
    expect(screen.getByRole('button', { name: 'Bold' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Italic' })).toBeOnTheScreen();
  });

  it('takes no key, so a key pressed in a menu opened from a tool stays with the menu', async () => {
    await render(<FloatingToolbar testID="toolbar" aria-label="Text formatting" />);

    expect(screen.getByTestId('toolbar').props.onKeyDown).toBeUndefined();
  });

  it('hands nothing to a menu, a fragment or a spacer among its children, and leaves each tool its Tab stop', async () => {
    const seen = jest.fn();

    await render(
      <FloatingToolbar aria-label="Text formatting">
        <Probe seen={seen}>
          <Button aria-label="Menu" />
        </Probe>
        <>
          <Button aria-label="Bold" testID="bold" />
        </>
        <View testID="spacer" />
        <Button aria-label="Italic" testID="italic" />
      </FloatingToolbar>,
    );

    expect(seen.mock.calls.every(([props]) => Object.keys(props as object).length === 0)).toBe(true);
    expect(screen.getByTestId('spacer').props.focusable).toBeUndefined();
    expect(screen.getByTestId('italic').props.focusable).toBe(screen.getByTestId('bold').props.focusable);
    expect(screen.getByRole('button', { name: 'Menu' })).toBeOnTheScreen();
  });

  it('forwards the props it was not asked for', async () => {
    const onKeyDown: ComponentProps<typeof FloatingToolbar>['onKeyDown'] = () => undefined;
    await render(<FloatingToolbar testID="toolbar" accessibilityHint="Formats" onKeyDown={onKeyDown} />);

    expect(screen.getByTestId('toolbar').props.accessibilityHint).toBe('Formats');
    expect(screen.getByTestId('toolbar').props.onKeyDown).toBe(onKeyDown);
  });
});
