import { PortalHost } from '@rn-primitives/portal';
import { act, configure, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, View } from 'react-native';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';
import { AppScreen, followAccessibilityFocus, measureAt, windowOf } from '../../ui/overlay.testing';
import { Text } from '../../ui/text';
import { EditorKeyboardDock } from './editor-keyboard-dock';
import { EditorPanel, EditorPanelHeader, EditorPanelTitle } from './editor-panel';

// Jest runs no Reanimated frame into the props a query reads, so the opacity an overlay's fade starts at hides it.
configure({ defaultIncludeHiddenElements: true });

/** Where the content asks the panel to hang: a word 80px wide on the screen's third line. */
const ANCHOR: ContentRect = { x: 40, y: 120, width: 80, height: 20 };

/** The view announced as a dialog around `node`, or null where none is. */
function dialogAround(node: ReturnType<typeof screen.getByText>) {
  for (let around = node.parent; around !== null; around = around.parent) {
    if (around.props.role === 'dialog') return around;
  }
  return null;
}

function LinkPanelShell({ holdsFocus, anchor = ANCHOR }: { holdsFocus?: boolean; anchor?: ContentRect }) {
  return (
    <>
      <AppScreen />
      <EditorPanel open onOpenChange={() => undefined} anchor={anchor} holdsFocus={holdsFocus}>
        <EditorPanelHeader>
          <EditorPanelTitle>Link</EditorPanelTitle>
        </EditorPanelHeader>
        <Text>Where the link goes</Text>
      </EditorPanel>
      <PortalHost />
    </>
  );
}

describe('EditorPanel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    measureAt(ANCHOR);
  });

  afterEach(async () => {
    // The panel is still drawn here, and follows the window as it changes.
    await act(async () => windowOf(750, 1334));
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  /** Lets the overlays' motion run to its end on Jest's clock. */
  const finishMotion = () => act(() => jest.advanceTimersByTimeAsync(600));

  it('opens as a dialog from the bottom on a phone', async () => {
    windowOf(375, 812);
    await render(<LinkPanelShell />);
    await finishMotion();

    const title = screen.getByRole('heading', { name: 'Link' });
    expect(dialogAround(title)).toHaveProp('aria-labelledby', title.props.nativeID);
    // A sheet is modal: the screen behind it is hidden from screen readers.
    expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', true);
  });

  it('opens as a popover on a tablet', async () => {
    windowOf(1024, 768);
    await render(<LinkPanelShell />);
    await finishMotion();

    const title = screen.getByRole('heading', { name: 'Link' });
    expect(dialogAround(title)).toHaveProp('aria-labelledby', title.props.nativeID);
    // A popover leaves the screen behind it to screen readers.
    expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', false);
  });

  it.each([
    ['phone', 375, 812],
    ['tablet', 1024, 768],
  ])('a non-modal panel leaves the focus where it was, on a %s', async (_, width, height) => {
    windowOf(width, height);
    followAccessibilityFocus();
    await render(<LinkPanelShell holdsFocus={false} />);
    await finishMotion();

    const title = screen.getByRole('heading', { name: 'Link' });
    expect(dialogAround(title)).toHaveProp('aria-labelledby', title.props.nativeID);
    expect(screen.getByText('Where the link goes')).toBeOnTheScreen();
    expect(AccessibilityInfo.setAccessibilityFocus).not.toHaveBeenCalled();
    expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', false);
  });

  it('a modal panel takes the accessibility focus as it opens', async () => {
    windowOf(375, 812);
    followAccessibilityFocus();
    await render(<LinkPanelShell />);
    await finishMotion();

    expect(AccessibilityInfo.setAccessibilityFocus).toHaveBeenCalled();
  });

  it('draws nothing while closed', async () => {
    windowOf(375, 812);
    await render(
      <>
        <EditorPanel open={false} onOpenChange={() => undefined} anchor={ANCHOR}>
          <EditorPanelTitle>Link</EditorPanelTitle>
        </EditorPanel>
        <PortalHost />
      </>,
    );
    await finishMotion();

    expect(screen.queryByRole('heading', { name: 'Link' })).toBeNull();
  });

  it('says where a part belongs when drawn outside it', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await expect(render(<EditorPanelTitle>Link</EditorPanelTitle>)).rejects.toThrow(
        'EditorPanelTitle must be inside EditorPanel',
      );
    } finally {
      error.mockRestore();
    }
  });

  it('a non-modal panel sits on the docked toolbar on a phone, not over it', async () => {
    windowOf(375, 812);
    await render(
      <>
        <EditorKeyboardDock testID="toolbar-dock">
          <Text>Toolbar</Text>
        </EditorKeyboardDock>
        <LinkPanelShell holdsFocus={false} />
      </>,
    );
    await act(async () => {
      screen
        .getByTestId('toolbar-dock')
        .props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 44 } } });
      jest.advanceTimersByTime(16);
    });

    const panel = dialogAround(screen.getByRole('heading', { name: 'Link' }));
    expect(panel?.parent).toHaveAnimatedStyle({ bottom: 44 });
    expect(screen.getByTestId('toolbar-dock')).toHaveAnimatedStyle({ bottom: 0 });
  });

  it('closes the popover at a moved anchor and opens it at the new one', async () => {
    windowOf(1024, 768);
    const view = await render(<LinkPanelShell />);
    await finishMotion();
    const measure = jest.mocked(View.prototype.measure);
    const measured = measure.mock.calls.length;

    await view.rerender(<LinkPanelShell anchor={{ ...ANCHOR, y: 400 }} />);
    await finishMotion();

    expect(measure.mock.calls.length).toBeGreaterThan(measured);
    const title = screen.getByRole('heading', { name: 'Link' });
    expect(dialogAround(title)).toHaveProp('aria-labelledby', title.props.nativeID);
    expect(screen.getAllByRole('heading', { name: 'Link' })).toHaveLength(1);
  });

  it('switches from a sheet to a popover as the window widens', async () => {
    windowOf(375, 812);
    await render(<LinkPanelShell />);
    await finishMotion();
    expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', true);

    await act(async () => windowOf(1024, 768));
    await finishMotion();

    expect(screen.getByRole('heading', { name: 'Link' })).toBeOnTheScreen();
    expect(screen.getByTestId('app-screen')).toHaveProp('aria-hidden', false);
  });
});
