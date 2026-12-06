'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { cn } from '@/registry/bases/base-ui/lib/utils';
import { attachRef } from '../../shared/attach-ref';
import { createFamilyContext } from '@/registry/bases/base-ui/lib/family-context';
import type { ProfileEditorMessages } from '../messages';

type EmailPreviewScheme = 'light' | 'dark';

const SCHEME_QUERY = /@media\s*\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)/gi;
const HEIGHT_MESSAGE = 'email-preview-height';

function randomNonce(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * `html` as the frame loads it. Each `prefers-color-scheme` query is answered for `scheme`, since a frame's
 * query follows the viewer's system, or an emulator's scheme, whatever the frame's own `color-scheme` says.
 * A script reports the body's height to the parent; the policy lets only that script run, by its `nonce`, so
 * a script or a handler in the email's own markup stays inert as in a frame that runs none.
 */
function framed(html: string, scheme: EmailPreviewScheme, nonce: string): string {
  const answered = html.replace(SCHEME_QUERY, (_query, asked: string) =>
    asked.toLowerCase() === scheme ? '@media all' : '@media not all',
  );
  const policy = `<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'">`;
  const report =
    `<script nonce="${nonce}">(function(){var last=-1;function send(){` +
    'var h=Math.ceil(document.body.getBoundingClientRect().height);' +
    `if(h!==last){last=h;parent.postMessage({type:'${HEIGHT_MESSAGE}',height:h},'*');}}` +
    "new ResizeObserver(send).observe(document.body);addEventListener('load',send);send();})();</script>";
  const head = /<head[^>]*>/i.exec(answered);
  const withPolicy = head
    ? answered.slice(0, head.index + head[0].length) + policy + answered.slice(head.index + head[0].length)
    : policy + answered;
  const end = withPolicy.toLowerCase().lastIndexOf('</body>');
  return end < 0 ? withPolicy + report : withPolicy.slice(0, end) + report + withPolicy.slice(end);
}

/**
 * The scheme of the theme `element` sits in: dark inside a `.dark` scope, else light. It follows a theme
 * switched later, as a class on any ancestor; light until the element mounts.
 */
function useSchemeAround(element: HTMLElement | null): EmailPreviewScheme {
  const [scheme, setScheme] = useState<EmailPreviewScheme>('light');
  // Before the first paint, so a frame in the other scheme never loads only to be replaced.
  useLayoutEffect(() => {
    if (!element) return;
    const read = () => setScheme(element.closest('.dark') ? 'dark' : 'light');
    read();
    const observer = new MutationObserver(read);
    for (let node = element.parentElement; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['class'] });
    }
    return () => observer.disconnect();
  }, [element]);
  return scheme;
}

/** What the root hands the parts drawn inside it. */
interface EmailPreviewState {
  /** The rendered email's document. */
  html: string;
  /** The scheme of the theme around the root, which the frame answers the email's scheme queries in. */
  scheme: EmailPreviewScheme;
  /** The frame's accessible name, in the host's words. */
  title: string;
}

const [EmailPreviewProvider, useEmailPreview] = createFamilyContext<EmailPreviewState>('EmailPreview');

type EmailPreviewProps = ComponentProps<'div'> & {
  /** The rendered email's document. */
  html: string;
  /**
   * The subject as rendered, variables filled, which the header draws when the preview is given no children; none,
   * or an empty one, draws no heading.
   */
  subject?: string;
  /** The preheader as rendered; none, or an empty one, draws no line. */
  preheader?: string;
  /** The sender's name the inbox line shows; none draws no line. */
  sender?: string;
  messages: ProfileEditorMessages;
  /**
   * The parts a host places: `EmailPreviewHeader` with `EmailPreviewSubject`, `EmailPreviewSender` and
   * `EmailPreviewPreheader`, and `EmailPreviewFrame`. Given none, the preview draws the header from `subject`,
   * `sender` and `preheader`, then the frame.
   */
  children?: ReactNode;
};

/**
 * The rendered email as a mail client shows an open message: the subject, sender and preheader over a hairline,
 * then the email, whose own background is the only surface. The email is drawn at the preview's own width, so
 * its narrow-screen rules apply wherever the preview is narrow, and in the scheme of the theme around it. The
 * frame is as tall as the email, so the page scrolls rather than the frame.
 */
function EmailPreview({
  html,
  subject,
  preheader,
  sender,
  messages,
  className,
  children,
  ref,
  ...props
}: EmailPreviewProps): ReactNode {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const scheme = useSchemeAround(element);
  const attach = useCallback((node: HTMLDivElement | null) => attachRef(setElement, ref)(node), [ref]);
  return (
    <div data-slot="email-preview" className={cn('flex flex-col', className)} {...props} ref={attach}>
      <EmailPreviewProvider value={{ html, scheme, title: messages.emailPreview }}>
        {children ?? (
          <>
            <EmailPreviewHeader>
              {subject && <EmailPreviewSubject>{subject}</EmailPreviewSubject>}
              {sender && <EmailPreviewSender>{sender}</EmailPreviewSender>}
              {preheader && <EmailPreviewPreheader>{preheader}</EmailPreviewPreheader>}
            </EmailPreviewHeader>
            <EmailPreviewFrame />
          </>
        )}
      </EmailPreviewProvider>
    </div>
  );
}

/** The lines over the email, as a mail client heads an open message, over a hairline. */
function EmailPreviewHeader({ className, ...props }: ComponentProps<'header'>): ReactNode {
  return (
    <header
      data-slot="email-preview-header"
      className={cn('flex min-w-0 flex-col gap-0.5 border-b pb-3', className)}
      {...props}
    />
  );
}

/** The subject line, the header's heading. */
function EmailPreviewSubject({ className, ...props }: ComponentProps<'h2'>): ReactNode {
  return (
    <h2 data-slot="email-preview-subject" className={cn('truncate text-base font-medium', className)} {...props} />
  );
}

/** Who sent the email, under the subject. */
function EmailPreviewSender({ className, ...props }: ComponentProps<'p'>): ReactNode {
  return (
    <p
      data-slot="email-preview-sender"
      className={cn('text-muted-foreground truncate text-sm', className)}
      {...props}
    />
  );
}

/** The preheader, the line a mail client shows after the subject in a list of messages. */
function EmailPreviewPreheader({ className, ...props }: ComponentProps<'p'>): ReactNode {
  return (
    <p
      data-slot="email-preview-preheader"
      className={cn('text-muted-foreground truncate text-sm', className)}
      {...props}
    />
  );
}

/**
 * The email itself, in a sandboxed frame that runs none of its scripts, at the width it is placed at and as tall as
 * the email. It is named by the root's `messages.emailPreview` unless given a `title`.
 */
function EmailPreviewFrame({
  className,
  style,
  ref,
  ...props
}: Omit<ComponentProps<'iframe'>, 'srcDoc' | 'sandbox' | 'children'>): ReactNode {
  const { html, scheme, title } = useEmailPreview('EmailPreviewFrame');
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const attach = useCallback(
    (node: HTMLIFrameElement | null) =>
      attachRef((own: HTMLIFrameElement | null) => {
        frame.current = own;
      }, ref)(node),
    [ref],
  );

  useEffect(() => {
    const read = (event: MessageEvent) => {
      if (event.source === null || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { type?: unknown; height?: unknown } | null;
      if (data?.type !== HEIGHT_MESSAGE || typeof data.height !== 'number' || !Number.isFinite(data.height)) return;
      setHeight(Math.max(0, data.height));
    };
    window.addEventListener('message', read);
    return () => window.removeEventListener('message', read);
  }, []);

  const srcDoc = useMemo(() => framed(html, scheme, randomNonce()), [html, scheme]);

  return (
    // A new frame per scheme: Chromium kept the first document when `srcdoc` changed before it loaded.
    <iframe
      key={scheme}
      data-slot="email-preview-frame"
      data-scheme={scheme}
      title={title}
      className={cn('block w-full', height === null && 'h-96', className)}
      style={{ colorScheme: scheme, height: height ?? undefined, ...style }}
      {...props}
      ref={attach}
      sandbox="allow-scripts"
      srcDoc={srcDoc}
    />
  );
}

export {
  EmailPreview,
  EmailPreviewFrame,
  EmailPreviewHeader,
  EmailPreviewPreheader,
  EmailPreviewSender,
  EmailPreviewSubject,
};
export type { EmailPreviewProps };
