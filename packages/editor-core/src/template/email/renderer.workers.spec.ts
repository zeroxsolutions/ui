import { describe, expect, it } from 'vitest';
// The built package, as a consumer's worker loads it: from source, Vite would bundle what the build left external.
import { createEmailRenderer, type EmailBlock } from '../../../dist/template/email/index.js';
import { FIXTURE_LAYOUT_PROPS, FIXTURE_THEME } from './fixtures.fixture.js';

const paragraph: EmailBlock = { id: 'p1', type: 'paragraph', attributes: {}, content: { text: 'Hi' } };

function render(css?: string): string {
  return createEmailRenderer({ theme: FIXTURE_THEME, css }).render({
    blocks: [paragraph],
    subject: 's',
    preheader: null,
    locale: 'en',
    variables: {},
    variableTypes: {},
    layoutProps: FIXTURE_LAYOUT_PROPS,
  }).html;
}

describe('the email renderer inside the Workers runtime', () => {
  it('inlines the base sheet into a paragraph when the product gives no css', () => {
    expect(render()).toMatch(/style="[^"]*color:#09090B[^"]*"[^>]*>Hi</);
  });

  it("inlines a product's rule, and writes its query's style for the paragraph in the head", () => {
    const html = render('.zx-text{color:#123456}@media (max-width:600px){.zx-text{color:#654321}}');
    expect(html).toMatch(/style="[^"]*color:#123456[^"]*"[^>]*>Hi</);
    expect(html).toContain('{color:#654321 !important}');
  });
});
