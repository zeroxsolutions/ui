/// <reference types="jest" />
/// <reference types="node" />
module.exports = {
  displayName: '@zeroxsolutions/native-ui',
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  resolver: '<rootDir>/jest.resolver.cjs',
  // The CI gate runs these specs beside the native preview's Metro web exports, which take every core;
  // there a spec that settles an Animated value in well under a second locally ran past jest's 5s default.
  testTimeout: 30_000,
  moduleFileExtensions: ['ts', 'js', 'html', 'tsx', 'jsx'],
  moduleNameMapper: {
    '[.]svg$': '@nx/expo/plugins/jest/svg-mock',
    // Icon, Input, Textarea, Skeleton, the chart's theme and the colour scheme have one file per engine, and the registry ships one of them as icon.tsx, input.tsx, textarea.tsx, skeleton.tsx, lib/chart-theme.ts and lib/color-scheme.ts; the specs run NativeWind's.
    // A composed component under components/<category>/ imports Icon, Input and Skeleton as ../../ui/icon, ../../ui/input and ../../ui/skeleton, a spec under icons/lucide/ Icon as ../../ui/icon, and a lib file the chart's
    // theme and the colour scheme as ./chart-theme and ./color-scheme; the email preview reads the colour scheme as
    // ../../lib/color-scheme.
    '^(?:[.]|[.][.](?:/[.][.])?/ui)/icon$': '<rootDir>/src/registry/ui/icon.nativewind.tsx',
    '^(?:[.]|[.][.]/[.][.]/ui)/input$': '<rootDir>/src/registry/ui/input.nativewind.tsx',
    '^[.]/textarea$': '<rootDir>/src/registry/ui/textarea.nativewind.tsx',
    '^(?:[.]|[.][.]/[.][.]/ui)/skeleton$': '<rootDir>/src/registry/ui/skeleton.nativewind.tsx',
    '^(?:[.]|[.][.]/lib)/chart-theme$': '<rootDir>/src/registry/lib/chart-theme.nativewind.ts',
    '^(?:[.]|[.][.](?:/[.][.])?/lib)/color-scheme$': '<rootDir>/src/registry/lib/color-scheme.nativewind.ts',
    // editor-core exports its subpaths to `import` only, which Jest's `require` does not match; its tests build it first.
    '^@zeroxsolutions/editor-core/(.*)$': '<rootDir>/../editor-core/dist/$1',
    // The demos import the items as an app does; build-registry writes NativeWind's Vega sources there.
    '^@/(.*)$': '<rootDir>/dist/src/nativewind-vega/$1',
    // The preview imports each style's demos through `@styles/<style>/`, which each preview app points at
    // its engine's sources.
    '^@styles/([^/]+)/(.*)$': '<rootDir>/dist/src/nativewind-$1/$2',
  },
  // jest-expo's preset list plus lucide-react-native, @rn-primitives, d3's modules, shiki, @tanstack/react-table and
  // its table-core, unified's remark parser and react-markdown, each with the modules it imports, and
  // get-east-asian-width, which editor-core's template module imports. Under pnpm a
  // package sits in a nested node_modules the preset leaves untransformed unless it names the package;
  // lucide-react-native's react-native build, d3's modules, shiki's, react-table's and the remark family's are ES
  // modules, and @rn-primitives' dist holds raw JSX.
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|d3-[a-z-]+|internmap|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|lucide-react-native|@rn-primitives|@tanstack/(?:react-table|table-core)|shiki|@shikijs|oniguruma-[a-z-]+|regex(?:-[a-z]+)?|hast-util-[a-z-]+|mdast-util-[a-z-]+|micromark(?:-[a-z-]+)?|unist-util-[a-z-]+|vfile(?:-message)?|@ungap|ccount|character-entities(?:-[a-z0-9]+)?|(?:comma|space)-separated-tokens|stringify-entities|property-information|html-void-elements|devlop|dequal|trim-lines|zwitch|unified|remark-[a-z]+|react-markdown|bail|trough|is-plain-obj|is-(?:alphabetical|alphanumerical|decimal|hexadecimal)|character-reference-invalid|decode-named-character-reference|parse-entities|escape-string-regexp|longest-streak|markdown-table|estree-util-[a-z-]+|html-url-attributes|get-east-asian-width))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  transform: {
    '[.]m?[jt]sx?$': [
      'babel-jest',
      {
        configFile: __dirname + '/.babelrc.js',
      },
    ],
    '^.+[.](bmp|gif|jpg|jpeg|mp4|png|psd|svg|webp|ttf|otf|m4v|mov|mp4|mpeg|mpg|webm|aac|aiff|caf|m4a|mp3|wav|html|pdf|obj)$':
      require.resolve('jest-expo/src/preset/assetFileTransformer.js'),
  },
  coverageDirectory: '../../coverage/packages/native-ui',
};
