import { Linking } from 'react-native';
import { linkHref } from '@/components/editor/web/editor/document/features/link/link-href';

/** The schemes a device opens from a link in a document. */
const OPENABLE = /^(https?|mailto|tel):/i;

/**
 * Opens `href`, which the content's WebView sent and so is not trusted, through `Linking`. An address the web's
 * `linkHref` refuses, or one that names no http, https, mailto or tel scheme, such as a relative one, opens nothing.
 */
async function openLink(href: unknown): Promise<void> {
  if (typeof href !== 'string') return;
  const address = href.trim();
  if (linkHref(address) === null || !OPENABLE.test(address)) return;
  // An address no app on the device opens rejects; the tap then does nothing.
  await Linking.openURL(address).catch(() => undefined);
}

export { openLink };
