/**
 * Self-contained inline SVG icon set (zero external icon dependencies, offline-ready).
 * All paths are static constants.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  logo: '<rect x="3" y="3" width="18" height="18" rx="3" /><path d="M7 9h4a3 3 0 0 1 0 6H7z" /><path d="M14 12h3M7 10.5H5.5M7 13.5H5.5" />',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />',
  circuit: '<path d="M3 8h4M3 16h4M7 5h5a7 7 0 0 1 0 14H7V5zM19 12h2" />',
  table: '<rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M3 14h18M9 4v16M15 9v11" />',
  simplify: '<path d="M4 7h7M4 17h4M13 17h7M15 5l5 5M20 5l-5 5M10 12h4" />',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />',
  testbench: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.75 3h10.5A2 2 0 0 0 19 18l-5-9V3M7 15h10" />',
  analysis: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />',
  learn: '<path d="M3 6.5L12 3l9 3.5-9 3.5-9-3.5z" /><path d="M6 9v6c0 1.8 2.7 3 6 3s6-1.2 6-3V9M21 8v6" />',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />',
  plus: '<path d="M12 5v14M5 12h14" />',
  menu: '<path d="M4 6h16M4 12h16M4 18h16" />',
  panelLeft: '<rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" />',
  sun: '<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />',
  close: '<path d="M18 6L6 18M6 6l12 12" />',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16" />',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16" />',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1" />',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />',
  info: '<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />',
  warning: '<path d="M12 3L2 20h20L12 3zM12 10v4M12 17h.01" />',
  check: '<path d="M5 12l5 5 9-10" />',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6" />',
};

/**
 * Creates a crisp stroked SVG icon element.
 * @param {keyof typeof ICON_PATHS} name
 * @param {{ size?: 'sm' | 'md' }} [options]
 * @returns {SVGSVGElement}
 */
export function icon(name, options = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon-svg');
  if (options.size === 'sm') svg.classList.add('sm');
  svg.innerHTML = ICON_PATHS[name] || ICON_PATHS.info;
  return svg;
}
