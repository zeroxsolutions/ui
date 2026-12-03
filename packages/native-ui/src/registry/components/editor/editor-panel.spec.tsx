import { PortalHost } from '@rn-primitives/portal';
import { act, configure, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions, View } from 'react-native';
import type { ContentRect } from '@/components/editor/web/editor/native/protocol';
import { AppScreen, followAccessibilityFocus } from '../../ui/overlay.testing';
import { Text } from '../../ui/text';
import { EditorPanel, EditorPanelHeader, EditorPanelTitle } from './editor-panel';

// Jest runs no Reanimated frame into the props a query reads, so the opacity an overlay's fade starts at hides it.
configure({ defaultIncludeHiddenElements: true });

/** Where the content asks the panel to hang: a word 80px wide on the screen's third line. */
const ANCHOR: ContentRect = { x: 40, y: 120, width: 80, height: 20 };

/** Lays the window out at `width` by `height` px. */
function windowOf(width: number, height: number) {
  Dimensions.set({
    window: { width, height, scale: 2, fontScale: 1 },
    screen: { width, height, scale: 2, fontScale: 1 },
  });
}

/** Reports the anchor's trigger where a device lays it out, at the anchor; Jest lays nothing out. */
function layOutAnchor() {
  jest
    .spyOn(View.prototype as unknown as { measure: (callback: (...args: number[]) => void) => void }, 'measure')
    .mockImplementation((callback) => callback(0, 0, ANCHOR.width, ANCHOR.height, ANCHOR.x, ANCHOR.y));
}

/** The view announced as a dialog around `node`, or null where none is. */
function dialogAround(node: ReturnType<typeof screen.getByText>) {
  for (let around = node.parent; around !== null; around = around.parent) {
    if (around.props.role === 'dialog') return around;
  }
  return null;
}

function LinkPanelShell({ holdsFocus }: { holdsFocus?: boolean }) {
  return (
    <>
      <AppScreen />
      <EditorPanel open onOpenChange={() => undefined} anchor={ANCHOR} holdsFocus={holdsFocus}>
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
    layOutAnchor();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    windowOf(750, 1334);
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
});
