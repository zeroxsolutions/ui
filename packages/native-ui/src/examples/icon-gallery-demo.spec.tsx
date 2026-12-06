import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo, DeviceEventEmitter } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { IconGalleryDemo } from './icon-gallery-demo';

/** The progress each stand-in icon's motion is at, by glyph, as of its last render. */
const mockProgress = new Map<string, SharedValue<number>>();

// Three stand-ins for the lucide folder, each moving through the real useIconMotion, so a spec reads how far
// the icon a tile holds has moved.
jest.mock('./lucide-icon-modules', () => {
  const { useIconMotion } = jest.requireActual<typeof import('@/lib/icon-motion')>('@/lib/icon-motion');
  const standIn = (glyph: string) =>
    function StandIn({ ref }: import('@/lib/icon-motion').AnimatedIconProps) {
      mockProgress.set(glyph, useIconMotion(ref));
      return null;
    };
  const modules: Record<string, Record<string, unknown>> = {
    './arrow-down-icon.tsx': { ArrowDownIcon: standIn('arrow-down') },
    './arrow-up-icon.tsx': { ArrowUpIcon: standIn('arrow-up') },
    './copy-icon.tsx': { CopyIcon: standIn('copy') },
  };
  const lucideIconModules = (key: string) => modules[key];
  lucideIconModules.keys = () => Object.keys(modules);
  return { lucideIconModules };
});

/** Answers the reduce-motion setting with `enabled`. */
function reduceMotion(enabled: boolean): void {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(enabled);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation(() => DeviceEventEmitter.addListener('unheard', () => undefined));
}

/** Lets `ms` pass on Jest's clock, running the animation frames due in it. */
const elapse = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

const tile = (glyph: string) => screen.findByRole('button', { name: glyph });

beforeEach(() => {
  mockProgress.clear();
  reduceMotion(false);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('IconGalleryDemo', () => {
  it('marks the tile of the icon tapped, and no other', async () => {
    await render(<IconGalleryDemo />);

    await userEvent.press(await tile('arrow-up'));

    expect(screen.getByRole('button', { name: 'arrow-up' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'copy' })).not.toBeSelected();
  });

  it('starts the icon of the tile pressed, and lets the release leave it playing', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<IconGalleryDemo />);
    const control = await tile('arrow-up');
    await elapse(0);

    await user.press(control);
    await elapse(50);

    expect(mockProgress.get('arrow-up')?.value).toBeGreaterThan(0);
    expect(mockProgress.get('copy')?.value).toBe(0);
  });

  it('moves no icon on press under reduced motion', async () => {
    reduceMotion(true);
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<IconGalleryDemo />);
    const control = await tile('arrow-up');
    await elapse(0);

    await user.press(control);
    for (const ms of [50, 100, 200]) {
      await elapse(ms);
      expect(mockProgress.get('arrow-up')?.value).toBe(0);
    }
  });
});
