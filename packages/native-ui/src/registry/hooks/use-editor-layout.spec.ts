import { renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { useEditorLayout } from './use-editor-layout';

/** Lays the window out at `width` by `height` px, as a phone or a tablet held either way would. */
function windowOf(width: number, height: number) {
  Dimensions.set({
    window: { width, height, scale: 2, fontScale: 1 },
    screen: { width, height, scale: 2, fontScale: 1 },
  });
}

afterEach(() => {
  windowOf(750, 1334);
});

describe('useEditorLayout', () => {
  it.each([
    [375, 812, 'phone'],
    [639, 900, 'phone'],
    [640, 900, 'tablet'],
    [768, 1024, 'tablet'],
  ])('lays a window %ipx by %ipx out as a %s', async (width, height, size) => {
    windowOf(width, height);

    const { result } = await renderHook(() => useEditorLayout());

    expect(result.current.size).toBe(size);
  });

  it('puts panels side by side only on a landscape tablet', async () => {
    windowOf(375, 812);
    expect((await renderHook(() => useEditorLayout())).result.current.sideBySide).toBe(false);
    windowOf(768, 1024);
    expect((await renderHook(() => useEditorLayout())).result.current.sideBySide).toBe(false);
    windowOf(1024, 768);
    expect((await renderHook(() => useEditorLayout())).result.current.sideBySide).toBe(true);
  });
});
