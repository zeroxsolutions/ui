// The types of the matchers `setUpTests` adds, which reanimated declares in its typings and not in its exports.
import type {} from 'react-native-reanimated/lib/typescript/jestUtils';

// Expo installs these globals as lazy getters that load their module on first read, and Jest refuses
// that load once a test file is importing. Reading each here, before any test file loads, settles it.
const lazyGlobals = [
  'TextDecoderStream',
  'TextEncoderStream',
  'URL',
  'URLSearchParams',
  'DOMException',
  '__ExpoImportMetaRegistry',
  'structuredClone',
  'fetch',
];

for (const name of lazyGlobals) {
  void (globalThis as Record<string, unknown>)[name];
}

// Animations run on Jest's timers, and `toHaveAnimatedStyle` reads where they have got to.
require('react-native-reanimated').setUpTests();
