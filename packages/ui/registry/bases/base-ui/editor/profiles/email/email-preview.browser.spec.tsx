import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import '../../../../../../test/nova-style.css';
import { DEFAULT_PROFILE_MESSAGES } from '../messages';
import {
  EmailPreview,
  EmailPreviewFrame,
  EmailPreviewHeader,
  EmailPreviewSender,
  EmailPreviewSubject,
} from './email-preview';

const html = '<!doctype html><html><head></head><body><p>Hi Lan</p></body></html>';

describe('EmailPreview', () => {
  it('draws the header the host composed above the email', async () => {
    await render(
      <div className="style-nova">
        <EmailPreview html={html} messages={DEFAULT_PROFILE_MESSAGES}>
          <EmailPreviewHeader>
            <EmailPreviewSubject>
              Welcome <a href="https://example.test/welcome">aboard</a>
            </EmailPreviewSubject>
            <EmailPreviewSender>Example</EmailPreviewSender>
          </EmailPreviewHeader>
          <EmailPreviewFrame />
        </EmailPreview>
      </div>,
    );

    await expect.element(page.getByRole('heading', { name: 'Welcome aboard' })).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'aboard' })).toBeVisible();
    await expect.element(page.getByText('Example')).toBeVisible();
    const frame = page.getByTitle('Email preview');
    await expect.element(frame).toBeVisible();
    await expect.element(frame).toHaveAttribute('srcdoc', expect.stringContaining('Hi Lan'));
  });

  it('draws no heading without a subject', async () => {
    await render(
      <div className="style-nova">
        <EmailPreview html={html} sender="Example" messages={DEFAULT_PROFILE_MESSAGES} />
      </div>,
    );

    await expect.element(page.getByText('Example')).toBeVisible();
    await expect.element(page.getByRole('heading')).not.toBeInTheDocument();
  });
});
