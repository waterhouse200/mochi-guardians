// Drawn icons (no emoji), inline SVG so they scale and take colour from CSS.
const svg = (body: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const IC = {
  /** In-level Sugar: a wrapped pink candy. */
  sugar: svg('<path d="M2.5 7.5 7 10v4l-4.5 2.5zM21.5 7.5 17 10v4l4.5 2.5z" fill="#ff8c9a"/><circle cx="12" cy="12" r="5.6" fill="#ffb6c9"/><path d="M9 10.6c1.6-1.6 4.4-1.6 6 0" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>'),
  /** Star Candy (meta currency). */
  candy: svg('<path d="M12 2.2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8-6.1-3.5-6.1 3.5 1.4-6.8L2.2 9.3l6.9-.8z" fill="#ffd27a" stroke="#c9962e" stroke-width="1.2" stroke-linejoin="round"/><circle cx="10" cy="10" r="1.6" fill="#fff6dc"/>'),
  jar: svg('<rect x="5.5" y="7" width="13" height="14.5" rx="4.5" fill="#ffe1e6" stroke="#ff8c9a" stroke-width="1.5"/><path d="M6.5 14.5h11v3a3.5 3.5 0 0 1-3.5 3.5h-4a3.5 3.5 0 0 1-3.5-3.5z" fill="#ff8c9a"/><rect x="7" y="3" width="10" height="4.5" rx="1.6" fill="#ef6b4a"/>'),
  gem: svg('<path d="M7 3h10l5 6-10 12L2 9z" fill="#c9a0ff" stroke="#7a4fd0" stroke-width="1.3" stroke-linejoin="round"/><path d="M2 9h20M7 3l5 6 5-6M12 9v12" stroke="#7a4fd0" stroke-width="1" fill="none"/><path d="M8 5.5l2 2.4" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>'),
  frag: svg('<path d="M12 2l7.5 9L12 22 4.5 11z" fill="#9fd8ff" stroke="#4aa3df" stroke-width="1.3" stroke-linejoin="round"/><path d="M4.5 11h15M12 2l-3 9 3 11 3-11z" stroke="#4aa3df" stroke-width="1" fill="none"/>'),
  gift: svg('<rect x="3.5" y="10" width="17" height="11" rx="2" fill="#ef6b4a"/><rect x="2.5" y="6.5" width="19" height="4.5" rx="1.5" fill="#ff8c6e"/><rect x="10.5" y="6.5" width="3" height="14.5" fill="#ffd27a"/><path d="M12 6.5C10 2 5.5 3.5 7.5 6.5zM12 6.5c2-4.500 6.500-3 4.500 0z" fill="#ffd27a"/>'),
  chest: svg('<path d="M3 11a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v1H3z" fill="#c98f52" stroke="#6b4b2a" stroke-width="1.2"/><rect x="3" y="12" width="18" height="8.500" rx="1.5" fill="#a9743f" stroke="#6b4b2a" stroke-width="1.2"/><rect x="10" y="10.500" width="4" height="5" rx="1" fill="#ffd27a" stroke="#8a6a1a" stroke-width="1"/>'),
  home: svg(`<path d="M3 11.500 12 4l9 7.500M5.500 10v9.500h13V10" ${line}/>`),
  mochi: svg(`<path d="M3.500 14c0-6 3.800-9.500 8.500-9.500s8.500 3.500 8.500 9.500c0 3.500-3.800 5.500-8.500 5.500S3.500 17.500 3.500 14z" ${line}/><path d="M8.500 12.500c.6-.8 1.600-.8 2.200 0M13.300 12.500c.6-.8 1.600-.8 2.200 0" ${line}/>`),
  up: svg(`<path d="M12 20V5M5.500 11.500 12 5l6.500 6.500" ${line}/>`),
  trophy: svg(`<path d="M7.500 4h9v5a4.500 4.500 0 0 1-9 0zM7.500 6H4c0 3 1.500 4.500 3.800 4.800M16.500 6H20c0 3-1.500 4.500-3.800 4.800M12 13.500V17M8.500 20h7M9.500 17h5" ${line}/>`),
  back: svg(`<path d="M14.500 5 7.500 12l7 7" ${line}/>`),
  check: svg(`<path d="M5 12.500 10 17.500 19.500 7" ${line}/>`),
  lock: svg(`<rect x="5.500" y="11" width="13" height="9.500" rx="2" ${line}/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3" ${line}/>`),
  forge: svg('<path d="M4 9h11l5-2v3l-5 1.500v1.500h-3v3h3v3H6v-3h3v-3H4z" fill="#ffd27a" stroke="#8a6a1a" stroke-width="1" stroke-linejoin="round"/>'),
  bolt: svg('<path d="M13 2 4.500 13.500H11L10 22l8.500-11.500H12z" fill="#ffd27a" stroke="#c9962e" stroke-width="1" stroke-linejoin="round"/>'),
  air: svg(`<path d="M3 9h10.500a2.500 2.500 0 1 0-2.500-2.500M3 14h15a2.500 2.500 0 1 1-2.500 2.500M3 11.500h6" ${line}/>`),
  land: svg(`<path d="M3 18.500h18M5.500 18.500 10 9l3.500 6 2-3 3 6.500" ${line}/>`),
};
