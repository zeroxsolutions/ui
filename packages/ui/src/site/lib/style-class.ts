import { DEFAULT_DOCS_STYLE, DOCS_STYLES } from '../constants/docs-styles';
import { STYLE_KEY } from '../hooks/use-remembered-choice';
import type { DocsStyle } from '../types/docs-style';
import { STYLE_PARAM } from './style-choice';

/** The class on `<html>` the style sheets draw `style` under, as upstream's sheets scope each style. */
export function styleClass(style: string): string {
  return `style-${style}`;
}

/** Puts `style`'s class on `root` in place of any other style's, leaving its other classes, the theme's among them. */
export function applyStyleClass(root: Element, style: DocsStyle): void {
  root.classList.remove(...DOCS_STYLES.map(styleClass));
  root.classList.add(styleClass(style));
}

/**
 * The body of the inline script that puts the page's style on `<html>` before the first paint, as
 * `currentStyle` chooses it: the URL's `?style=`, else the reader's last choice, else the default. The
 * pages are rendered once at build with the default, so only the browser knows the others; without the
 * script a page in another style would first paint in the default. It repeats `applyStyleClass`, because
 * it runs before any module loads.
 */
export function styleClassScript(): string {
  const styles = JSON.stringify(DOCS_STYLES);
  return `(function(){var s=${styles},d=${JSON.stringify(DEFAULT_DOCS_STYLE)},r=null;try{r=localStorage.getItem(${JSON.stringify(STYLE_KEY)})}catch(e){}var u=new URLSearchParams(location.search).get(${JSON.stringify(STYLE_PARAM)});var c=s.indexOf(u)>=0?u:s.indexOf(r)>=0?r:d;var e=document.documentElement;s.forEach(function(x){e.classList.remove(${JSON.stringify(styleClass(''))}+x)});e.classList.add(${JSON.stringify(styleClass(''))}+c)})();`;
}
