import { PortalHost } from '@rn-primitives/portal';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { zuiFonts } from '@/lib/fonts';
import { useModalOverlayShown } from '@/lib/overlay';
import { Toaster as LumaToaster } from '@styles/luma/components/ui/sonner';
import { Toaster as LyraToaster } from '@styles/lyra/components/ui/sonner';
import { Toaster as MaiaToaster } from '@styles/maia/components/ui/sonner';
import { Toaster as MiraToaster } from '@styles/mira/components/ui/sonner';
import { Toaster as NovaToaster } from '@styles/nova/components/ui/sonner';
import { Toaster as RheaToaster } from '@styles/rhea/components/ui/sonner';
import { Toaster as SeraToaster } from '@styles/sera/components/ui/sonner';
import { Toaster as VegaToaster } from '@styles/vega/components/ui/sonner';
import { Toaster as LumaBaseToaster } from '@styles/luma/components/ui/toast';
import { Toaster as LyraBaseToaster } from '@styles/lyra/components/ui/toast';
import { Toaster as MaiaBaseToaster } from '@styles/maia/components/ui/toast';
import { Toaster as MiraBaseToaster } from '@styles/mira/components/ui/toast';
import { Toaster as NovaBaseToaster } from '@styles/nova/components/ui/toast';
import { Toaster as RheaBaseToaster } from '@styles/rhea/components/ui/toast';
import { Toaster as SeraBaseToaster } from '@styles/sera/components/ui/toast';
import { Toaster as VegaBaseToaster } from '@styles/vega/components/ui/toast';

import { DemoBoundary } from './demo-boundary';
import { DEMO_NAMES, findDemo, scrollsItself } from './find-demo';
import {
  demoNameFromDeepLink,
  demoNameFromSearch,
  initialDemoName,
  styleFromSearch,
  styleOf,
  themeFromSearch,
  type ColorScheme,
  type PreviewStyle,
} from './preview-url';

void SplashScreen.preventAutoHideAsync();

/** The page's location on web; native has none, and reads the demo from the link that opened it. */
const location = Platform.OS === 'web' ? window.location : undefined;

/**
 * Each style's Toasters, sonner's and toast's. A style's demos raise toasts through that style's own sonner
 * and toast manager, whose toasts only its own Toasters draw.
 */
const TOASTERS = {
  vega: {
    Toaster: VegaToaster,
    BaseToaster: VegaBaseToaster,
  },
  luma: {
    Toaster: LumaToaster,
    BaseToaster: LumaBaseToaster,
  },
  lyra: {
    Toaster: LyraToaster,
    BaseToaster: LyraBaseToaster,
  },
  maia: {
    Toaster: MaiaToaster,
    BaseToaster: MaiaBaseToaster,
  },
  mira: {
    Toaster: MiraToaster,
    BaseToaster: MiraBaseToaster,
  },
  nova: {
    Toaster: NovaToaster,
    BaseToaster: NovaBaseToaster,
  },
  rhea: {
    Toaster: RheaToaster,
    BaseToaster: RheaBaseToaster,
  },
  sera: {
    Toaster: SeraToaster,
    BaseToaster: SeraBaseToaster,
  },
} as const satisfies Record<PreviewStyle, unknown>;

/** The demo a link names until the app has read the link, on native, where reading it is async. */
const LINK_UNREAD = Symbol('link unread');

function PreviewDemoList({
  missing,
  onOpen,
}: {
  missing: string | undefined;
  onOpen: (name: string) => void;
}): ReactNode {
  return (
    <View className="gap-2">
      {missing !== undefined && (
        <Text role="heading" className="font-sans-semibold text-destructive">
          No demo is named {missing}.
        </Text>
      )}
      {DEMO_NAMES.map((name) => (
        <Text key={name} role="link" className="text-primary underline" onPress={() => onOpen(name)}>
          {name}
        </Text>
      ))}
    </View>
  );
}

/**
 * The demo the app was opened on: the page's `?demo=` on web; on native the path after `/--/` of the link
 * that opened it, then of each link that reaches it while open, as Expo Go hands a scanned link to the
 * running app.
 * @returns the name, `undefined` for none, or {@link LINK_UNREAD} until native has read the link; and a
 * setter that opens another demo
 */
function usePreviewDemoName(): [string | undefined | typeof LINK_UNREAD, (name: string) => void] {
  const [name, setName] = useState<string | undefined | typeof LINK_UNREAD>(() =>
    location ? demoNameFromSearch(location.search) : LINK_UNREAD,
  );

  useEffect(() => {
    if (location) return;
    void initialDemoName(() => Linking.getInitialURL()).then((initial) =>
      setName((read) => (read === LINK_UNREAD ? initial : read)),
    );
    const subscription = Linking.addEventListener('url', ({ url }) => setName(demoNameFromDeepLink(url)));
    return () => subscription.remove();
  }, []);

  const open = (next: string): void => {
    if (!location) {
      setName(next);
      return;
    }
    const search = new URLSearchParams(location.search);
    search.set('demo', next);
    location.search = search.toString();
  };
  return [name, open];
}

interface PreviewProps {
  /**
   * The style a native update was published in, which the app reads from the update's manifest. On
   * native the preview draws it, `vega` when it is unset; on web it draws the page's `?style=`, `vega`
   * without one.
   */
  bundledStyle: string | undefined;
  /**
   * Shows `scheme` whatever the system's, the engine's own way; called before the first paint on web when
   * the page asks for a scheme with `?theme=`, and again whenever a different function is passed, so pass
   * one declared at module scope.
   */
  applyColorScheme: (scheme: ColorScheme) => void;
}

/** The style the preview draws: the page's `?style=` on web, the bundled one on native, `vega` without either. */
function previewStyleOf(bundledStyle: string | undefined): PreviewStyle {
  return (location ? styleFromSearch(location.search) : styleOf(bundledStyle)) ?? 'vega';
}

function PreviewScreen({ bundledStyle, applyColorScheme }: PreviewProps): ReactNode {
  const style = previewStyleOf(bundledStyle);
  const [loaded, error] = useFonts(zuiFonts);
  const [name, open] = usePreviewDemoName();
  const insets = useSafeAreaInsets();

  useLayoutEffect(() => {
    const scheme = location ? themeFromSearch(location.search) : undefined;
    if (scheme !== undefined) applyColorScheme(scheme);
  }, [applyColorScheme]);

  const ready = (loaded || error !== null) && name !== LINK_UNREAD;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  const selfScrolling = ready && name !== undefined && scrollsItself(name);

  const modalShown = useModalOverlayShown();
  if (!ready) return null;
  const Demo = name === undefined ? undefined : findDemo(style, name);

  const drawn = (
    // An open modal overlay hides the demo from screen readers on a device; the web's primitives hide
    // the page themselves, and focus returns into it while the overlay goes out.
    <View
      aria-hidden={Platform.OS !== 'web' && modalShown}
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      className={selfScrolling ? 'flex-1' : undefined}
    >
      {Demo !== undefined && name !== undefined ? (
        <DemoBoundary key={name} name={name}>
          <Demo />
        </DemoBoundary>
      ) : (
        <PreviewDemoList missing={name} onOpen={open} />
      )}
    </View>
  );

  if (selfScrolling) {
    return (
      <View className="bg-background flex-1 p-6">
        {drawn}
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <ScrollView className="bg-background flex-1" contentContainerClassName="p-6">
      {drawn}
      <StatusBar style="auto" />
    </ScrollView>
  );
}

/**
 * Draws the demo the address names, in the style it names, such as
 * `/native-preview/index.html?style=nova&demo=button-demo` on web or
 * `exp://u.expo.dev/<project>/--/button-demo` in Expo Go, in the colour scheme `?theme=light|dark` asks
 * for on web, or the system's without one; a name no demo has says so above the list of demos, and no
 * name lists them. A demo that scrolls itself fills the screen in place of the scroll view the others are
 * drawn in. The splash screen stays up until the fonts and, on native, the link are read.
 *
 * A preview app renders it as its root, after importing its engine's stylesheet; `@/` in this module and
 * the demos' `@/` resolve to that app's emitted sources. It holds the app's `PortalHost` and both Toasters, so
 * the app adds none; a demo's overlay draws there, above the demo and inside the safe area's provider, and its
 * toasts above that.
 */
function Preview(props: PreviewProps): ReactNode {
  const { Toaster, BaseToaster } = TOASTERS[previewStyleOf(props.bundledStyle)];
  return (
    <SafeAreaProvider>
      <BaseToaster>
        <PreviewScreen {...props} />
      </BaseToaster>
      <PortalHost />
      <Toaster />
    </SafeAreaProvider>
  );
}

export { Preview };
export type { PreviewProps };
