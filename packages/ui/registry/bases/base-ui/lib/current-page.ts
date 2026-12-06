/** Which link a list of pages or sections marks current, read off the page's path. */

/** `url` as the path the router answers for it: no query, fragment or trailing slash; another site's URL stays whole. */
function pathOf(url: string): string {
  return url.replace(/[?#].*$/, '').replace(/(?<=.)\/+$/, '');
}

/** Whether `url` is the page at `pathname`. A link to another site never is. */
function isCurrentPage(url: string, pathname: string): boolean {
  return pathOf(url) === pathOf(pathname);
}

/**
 * The one of `urls` whose section `pathname` is in, the deepest where several hold it; `undefined` where none does.
 * `/` holds the home page alone.
 */
function currentSection(urls: readonly string[], pathname: string): string | undefined {
  const path = pathOf(pathname);
  const within = (url: string): boolean => {
    const section = pathOf(url);
    return path === section || (section.length > 1 && path.startsWith(`${section}/`));
  };
  return urls
    .filter(within)
    .reduce<string | undefined>(
      (deepest, url) => (deepest === undefined || pathOf(url).length > pathOf(deepest).length ? url : deepest),
      undefined,
    );
}

export { currentSection, isCurrentPage };
