/**
 * Pure hash-routing helper and browser router.
 */

/**
 * Resolves a hash string to a registered route key.
 * @param {string} hash
 * @param {Set<string> | string[]} validRoutes
 * @param {string} defaultRoute
 * @returns {string}
 */
export function parseHashRoute(hash, validRoutes, defaultRoute) {
  const allowed = validRoutes instanceof Set ? validRoutes : new Set(validRoutes);
  const cleaned = typeof hash === 'string'
    ? hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase()
    : '';
  if (cleaned && allowed.has(cleaned)) {
    return cleaned;
  }
  return defaultRoute;
}

/**
 * Creates a client-side hash router.
 * @param {{ routes: string[], defaultRoute: string, onChange: (route: string) => void }} options
 */
export function createRouter({ routes, defaultRoute, onChange }) {
  const allowed = new Set(routes);
  let current = defaultRoute;

  function sync() {
    const next = parseHashRoute(window.location.hash, allowed, defaultRoute);
    current = next;
    onChange(next);
  }

  function navigate(route) {
    const target = allowed.has(route) ? route : defaultRoute;
    const desiredHash = `#/${target}`;
    if (window.location.hash !== desiredHash) {
      window.location.hash = desiredHash;
    } else if (current !== target) {
      sync();
    }
  }

  function start() {
    window.addEventListener('hashchange', sync);
    if (!window.location.hash) {
      window.location.replace(`#/${defaultRoute}`);
    }
    sync();
  }

  function destroy() {
    window.removeEventListener('hashchange', sync);
  }

  return {
    start,
    destroy,
    navigate,
    getCurrentRoute: () => current,
  };
}
