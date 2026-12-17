/** In-app navigation for code outside the router's components (quick-access commands, helpers). */
let navigator: ((to: string) => void) | null = null;
export const setNavigator = (fn: ((to: string) => void) | null) => {
  navigator = fn;
};

/** Paths the single-page app serves itself (everything else, like /api or the videos, is a normal page load). */
export const SPA_PATH = /^\/(?:$|kick(?:\/|$)|privacy$|support$|terms$|admin(?:\/|$))/;

/** Goes to a page of the site without reloading, so the browser's back goes to the page before it. */
export function go(path: string) {
  if (navigator && SPA_PATH.test(path.split(/[?#]/)[0]!)) navigator(path);
  else window.location.assign(path);
}
