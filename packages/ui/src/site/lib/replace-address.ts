/**
 * The `replace` of a Next app's `Host`: replaces the current history entry with `href`, an address on the current
 * page through the history API, which Next reads back into `useSearchParams` with no request, and any other through
 * `navigate`.
 */
export function replaceAddress(href: string, navigate: (href: string) => void): void {
  if (new URL(href, window.location.href).pathname === window.location.pathname) {
    // A `router.replace` fetches the page again, and where that answer does not match the page's tree, Next
    // retries the navigation with its default scroll and moves the page to the top.
    window.history.replaceState(null, '', href);
  } else {
    navigate(href);
  }
}
