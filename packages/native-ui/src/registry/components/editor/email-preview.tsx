import type { ComponentPropsWithRef, ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import type { DOMProps } from 'expo/dom';
import { CONTENT_STYLE } from '@/components/editor/web/content-style';
import type { ProfileEditorMessages } from '@/components/editor/web/editor/profiles/messages';
import { useColorScheme } from '../../lib/color-scheme';
import { editorWordsOf } from '../../lib/editor-words';
import { createFamilyContext } from '../../lib/family-context';
import { ItemDescription, ItemTitle } from '../../ui/item';
import { Separator } from '../../ui/separator';
import EmailPreviewFrameContent from './email-preview-frame';

/** The WebView grows with the email, so the screen scrolls rather than the frame. */
const EMAIL_PREVIEW_FRAME_DOM = { matchContents: true, scrollEnabled: false } as const satisfies DOMProps;

/** What the root hands the parts drawn inside it. */
interface EmailPreviewState {
  /** The rendered email's document. */
  html: string;
  /** The frame's accessible name, in the host's words. */
  title: string;
}

const [EmailPreviewProvider, useEmailPreview] = createFamilyContext<EmailPreviewState>('EmailPreview');

interface EmailPreviewProps extends Omit<ViewProps, 'children'> {
  /** The rendered email's document. */
  html: string;
  /** The subject as rendered, which the header draws when the preview is given no children; none draws no heading. */
  subject?: string;
  /** The preheader as rendered; none, or an empty one, draws no line. */
  preheader?: string;
  /** The sender's name the inbox line shows; none draws no line. */
  sender?: string;
  /** The host's words, over the English; the frame is named by `emailPreview`. */
  messages?: Partial<ProfileEditorMessages>;
  /**
   * The parts a host places: `EmailPreviewHeader` with `EmailPreviewSubject`, `EmailPreviewSender` and
   * `EmailPreviewPreheader`, and `EmailPreviewFrame`. Given none, the preview draws the header from `subject`,
   * `sender` and `preheader`, then the frame.
   */
  children?: ReactNode;
}

/**
 * The rendered email as a mail client shows an open message: the subject, sender and preheader over a hairline,
 * then the email, drawn by the web preview's own frame at the preview's width and in the app's scheme.
 *
 * Ruling (C1 I1 narrowing): `messages` is optional, where the web's is required, as every native editor's is; the
 * rest of the web's props are a `div`'s, of which it takes a view's.
 */
function EmailPreview({
  html,
  subject,
  preheader,
  sender,
  messages,
  children,
  ...props
}: EmailPreviewProps): ReactNode {
  const title = editorWordsOf(messages).emailPreview;
  return (
    <View {...props}>
      <EmailPreviewProvider value={{ html, title }}>
        {children ?? (
          <>
            <EmailPreviewHeader>
              {subject ? <EmailPreviewSubject>{subject}</EmailPreviewSubject> : null}
              {sender ? <EmailPreviewSender>{sender}</EmailPreviewSender> : null}
              {preheader ? <EmailPreviewPreheader>{preheader}</EmailPreviewPreheader> : null}
            </EmailPreviewHeader>
            <EmailPreviewFrame />
          </>
        )}
      </EmailPreviewProvider>
    </View>
  );
}

/** The lines over the email, as a mail client heads an open message, over a hairline. */
function EmailPreviewHeader({ children, ...props }: ViewProps): ReactNode {
  useEmailPreview('EmailPreviewHeader');
  return (
    <View {...props}>
      {children}
      <Separator />
    </View>
  );
}

/** The subject line, the header's heading. */
function EmailPreviewSubject(props: ComponentPropsWithRef<typeof ItemTitle>): ReactNode {
  useEmailPreview('EmailPreviewSubject');
  return <ItemTitle role="heading" {...props} />;
}

/** Who sent the email, under the subject. */
function EmailPreviewSender(props: ComponentPropsWithRef<typeof ItemDescription>): ReactNode {
  useEmailPreview('EmailPreviewSender');
  return <ItemDescription numberOfLines={1} {...props} />;
}

/** The preheader, the line a mail client shows after the subject in a list of messages. */
function EmailPreviewPreheader(props: ComponentPropsWithRef<typeof ItemDescription>): ReactNode {
  useEmailPreview('EmailPreviewPreheader');
  return <ItemDescription numberOfLines={1} {...props} />;
}

/**
 * The email itself, in the web preview's sandboxed frame drawn in a WebView: only the frame's own height report
 * runs, by its nonce, the email's scheme queries are answered in the app's scheme, and the frame is as tall as the
 * email. It is named by the root's `messages.emailPreview`.
 *
 * Ruling (C1 I1 narrowing): it takes none of the web's `iframe` props, which the WebView does not reach.
 */
function EmailPreviewFrame(): ReactNode {
  const { html, title } = useEmailPreview('EmailPreviewFrame');
  const theme = useColorScheme();
  return (
    <EmailPreviewFrameContent
      html={html}
      title={title}
      style={CONTENT_STYLE}
      theme={theme}
      dom={EMAIL_PREVIEW_FRAME_DOM}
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
