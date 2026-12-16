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
  // A jigsaw piece: knobs on top and right, sockets on the bottom and left.
  frag: svg('<path d="M3.5 7h4.3a3.2 3.2 0 1 1 6.4 0h4.3v4.3a3.2 3.2 0 1 1 0 6.4v4.3h-4.3a3.2 3.2 0 1 0-6.4 0H3.5v-4.3a3.2 3.2 0 1 0 0-6.4z" fill="#7cc6ff" stroke="#1f6fb5" stroke-width="2" stroke-linejoin="round"/><path d="M6.5 10.5h3.5M6.5 13.5h2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>'),
  gift: svg('<rect x="3.5" y="10" width="17" height="11" rx="2" fill="#ef6b4a"/><rect x="2.5" y="6.5" width="19" height="4.5" rx="1.5" fill="#ff8c6e"/><rect x="10.5" y="6.5" width="3" height="14.5" fill="#ffd27a"/><path d="M12 6.5C10 2 5.5 3.5 7.5 6.5zM12 6.5c2-4.500 6.500-3 4.500 0z" fill="#ffd27a"/>'),
  chest: svg('<path d="M3 11a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v1H3z" fill="#c98f52" stroke="#6b4b2a" stroke-width="1.2"/><rect x="3" y="12" width="18" height="8.500" rx="1.5" fill="#a9743f" stroke="#6b4b2a" stroke-width="1.2"/><rect x="10" y="10.500" width="4" height="5" rx="1" fill="#ffd27a" stroke="#8a6a1a" stroke-width="1"/>'),
  home: svg(`<path d="M3 11.500 12 4l9 7.500M5.500 10v9.500h13V10" ${line}/>`),
  mochi: svg(`<path d="M3.500 14c0-6 3.800-9.500 8.500-9.500s8.500 3.500 8.500 9.500c0 3.500-3.800 5.500-8.500 5.500S3.500 17.500 3.500 14z" ${line}/><path d="M8.500 12.500c.6-.8 1.600-.8 2.200 0M13.300 12.500c.6-.8 1.600-.8 2.200 0" ${line}/>`),
  /** Edit: a little pen. */
  pen: svg(`<path d="M4 20l1-4.5L15.500 5a2.100 2.100 0 0 1 3 3L8 18.500zM13.500 7l3 3" ${line}/>`),
  up: svg(`<path d="M12 20V5M5.500 11.500 12 5l6.500 6.500" ${line}/>`),
  trophy: svg(`<path d="M7.500 4h9v5a4.500 4.500 0 0 1-9 0zM7.500 6H4c0 3 1.500 4.500 3.800 4.800M16.500 6H20c0 3-1.500 4.500-3.800 4.800M12 13.500V17M8.500 20h7M9.500 17h5" ${line}/>`),
  /** Menu and settings: a little cog. */
  gear: svg(`<circle cx="12" cy="12" r="3.2" ${line}/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" ${line}/>`),
  music: svg(`<path d="M9 18V5.500l11-2.500V16" ${line}/><circle cx="6.500" cy="18" r="2.500" ${line}/><circle cx="17.500" cy="16" r="2.500" ${line}/>`),
  sound: svg(`<path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z" ${line}/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" ${line}/>`),
  dice: svg(`<rect x="4" y="4" width="16" height="16" rx="4" ${line}/><circle cx="9" cy="9" r="1.3" fill="currentColor"/><circle cx="15" cy="15" r="1.3" fill="currentColor"/><circle cx="15" cy="9" r="1.3" fill="currentColor"/><circle cx="9" cy="15" r="1.3" fill="currentColor"/>`),
  back: svg(`<path d="M14.500 5 7.500 12l7 7" ${line}/>`),
  check: svg(`<path d="M5 12.500 10 17.500 19.500 7" ${line}/>`),
  lock: svg(`<rect x="5.500" y="11" width="13" height="9.500" rx="2" ${line}/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3" ${line}/>`),
  forge: svg('<path d="M4 9h11l5-2v3l-5 1.500v1.500h-3v3h3v3H6v-3h3v-3H4z" fill="#ffd27a" stroke="#8a6a1a" stroke-width="1" stroke-linejoin="round"/>'),
  /** Play a video. */
  play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>'),
  bolt: svg('<path d="M13 2 4.500 13.500H11L10 22l8.500-11.500H12z" fill="#ffd27a" stroke="#c9962e" stroke-width="1" stroke-linejoin="round"/>'),
  air: svg(`<path d="M3 9h10.500a2.500 2.500 0 1 0-2.500-2.500M3 14h15a2.500 2.500 0 1 1-2.500 2.500M3 11.500h6" ${line}/>`),
  land: svg(`<path d="M3 18.500h18M5.500 18.500 10 9l3.500 6 2-3 3 6.500" ${line}/>`),
};

const dark = 'fill="none" stroke="#1b1a22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
/** One picture per Challenge perk, drawn dark so it sits on the perk's coloured tile. Element perks use the element glyph instead. */
export const PERK_IC: Record<string, string> = {
  /** Sharp Sticks: two crossed pointed sticks. */
  sharp: svg(`<path d="M5 19 17 7M19 19 7 7" ${dark}/><path d="M17 7l3-3M7 7 4 4" ${dark} stroke-width="3"/><path d="M20 4l-.6 3.6L16.400 4.600zM4 4l3.600.6L4.600 7.600z" fill="#1b1a22"/>`),
  /** Quick Paws: a paw print. */
  quick: svg('<ellipse cx="12" cy="15.500" rx="4.600" ry="3.800" fill="#1b1a22"/><circle cx="5.800" cy="11" r="2" fill="#1b1a22"/><circle cx="9.500" cy="7" r="2.100" fill="#1b1a22"/><circle cx="14.500" cy="7" r="2.100" fill="#1b1a22"/><circle cx="18.200" cy="11" r="2" fill="#1b1a22"/>'),
  /** Long Reach: range rings with a centre dot. */
  reach: svg(`<circle cx="12" cy="12" r="9" ${dark} stroke-dasharray="3 3"/><circle cx="12" cy="12" r="5" ${dark}/><circle cx="12" cy="12" r="1.800" fill="#1b1a22"/>`),
  /** Sweet Tooth: a wrapped candy. */
  sweet: svg(`<path d="M2.500 7.500 7 10v4l-4.500 2.500zM21.500 7.500 17 10v4l4.500 2.500z" fill="#1b1a22"/><circle cx="12" cy="12" r="5.400" ${dark}/><path d="M9.200 10.800c1.600-1.500 4-1.500 5.600 0" ${dark} stroke-width="1.600"/>`),
  /** Windfall: a stack of coins. */
  windfall: svg(`<ellipse cx="12" cy="7" rx="7" ry="3" ${dark}/><path d="M5 7v5c0 1.700 3.100 3 7 3s7-1.300 7-3V7M5 12v5c0 1.700 3.100 3 7 3s7-1.300 7-3v-5" ${dark}/>`),
  /** Sky Net: a net on a pole. */
  skynet: svg(`<path d="M4 21 11 12" ${dark} stroke-width="2.400"/><path d="M10 13a6 6 0 1 1 8.500-8.500A6 6 0 0 1 10 13z" ${dark}/><path d="M11 6.500l6 6M14.500 4.500l4 4M10 10l4 4" ${dark} stroke-width="1.300"/>`),
  /** Ground Pound: a hammer coming down on the ground. */
  pound: svg(`<rect x="6" y="3" width="12" height="7" rx="2" fill="#1b1a22"/><path d="M12 10v7M3 20.500h18M6 17l-2-1.500M18 17l2-1.500" ${dark}/>`),
  /** Sticky Floor: a puddle of goo with drips. */
  sticky: svg(`<path d="M3 17c0-2.500 4-4 9-4s9 1.500 9 4-4 3.500-9 3.500S3 19.500 3 17z" fill="#1b1a22"/><path d="M8 4c1.500 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4zM16 6c1.200 1.600 1.600 2.400 1.600 3.200a1.600 1.600 0 0 1-3.200 0c0-.8.400-1.600 1.600-3.200z" fill="#1b1a22"/>`),
  /** Dizzy Spell: a spiral with two stars. */
  daze: svg(`<path d="M12 12a1.500 1.500 0 1 1 1.500 1.500A3.500 3.500 0 1 1 9 10a5.500 5.500 0 1 1 5.500 9" ${dark}/><path d="M19 3l.7 1.800L21.500 5.500l-1.800.7L19 8l-.7-1.800-1.800-.7 1.800-.7z" fill="#1b1a22"/>`),
};
