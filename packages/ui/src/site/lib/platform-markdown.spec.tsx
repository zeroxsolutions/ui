import { renderToMarkdown } from 'fumadocs-core/server';
import { describe, expect, it } from 'vitest';

import { platformMarkdownComponents } from './platform-markdown';

const { PlatformTabs, PlatformTab } = platformMarkdownComponents({ origin: 'https://ui.zeroxsolutions.com' });

describe('platformMarkdownComponents', () => {
  it("prints each platform's tab under a bold label and keeps the headings inside at their own level", async () => {
    const text = await renderToMarkdown(
      <PlatformTabs>
        <PlatformTab platform="react">{'## Props\n\nWeb text.'}</PlatformTab>
        <PlatformTab platform="react-native">{'### Props\n\nNative text.'}</PlatformTab>
      </PlatformTabs>,
    );

    expect(text).toMatch(/^\*\*React\*\*$/m);
    expect(text).toMatch(/^\*\*React Native\*\*$/m);
    expect(text).not.toMatch(/^### React/m);
    expect(text).toMatch(/^## Props$/m);
    expect(text).toMatch(/^### Props$/m);
  });
});
