/** The schemes a link may open; an address naming no scheme opens in the site and is kept too. */
const SCHEMES: ReadonlySet<string> = new Set(['http', 'https', 'mailto', 'tel']);

/**
 * `href` where it opens a web, mail or phone address or one in the site, else null. The scheme is read as a
 * browser reads it, after dropping the control characters and spaces around the address and the tabs and newlines
 * inside it, so `java&#9;script:` is refused as `javascript:` is.
 */
export function linkHref(href: string): string | null {
  // eslint-disable-next-line no-control-regex -- the controls are what a browser drops from an address
  const read = href.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, '').replace(/[\t\n\r]/g, '');
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(read)?.[1];
  return scheme === undefined || SCHEMES.has(scheme.toLowerCase()) ? href : null;
}
