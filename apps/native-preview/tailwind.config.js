const { PREVIEW_STYLES, previewScreenSources, previewSources, sharedThemeFile } = require('./preview-style');

/** @type {import('tailwindcss').Config} */
module.exports = {
  // NativeWind 4.2.7 reads `darkMode: ['class']` as dark mode off; the docs' installation page sets this.
  darkMode: ['class', '.dark'],
  content: [
    './index.js',
    './src/**/*.{ts,tsx}',
    `${previewScreenSources()}/**/*.{ts,tsx}`,
    ...PREVIEW_STYLES.map((style) => `${previewSources(style)}/**/*.{ts,tsx}`),
    // The web editor a DOM component draws, whose classes are Tailwind 4's and the web's sheets draw.
    ...PREVIEW_STYLES.map((style) => `!${previewSources(style)}/components/editor/web/**`),
  ],
  presets: [require('nativewind/preset')],
  // What `shadcn add @zui/theme` merges into an app's Tailwind config.
  theme: require(sharedThemeFile('tailwind-theme.json')),
  plugins: [],
};
