/* Colours and fonts of the 3D map, one palette per site theme. Same brand tokens as the CSS in index.html. */
const shared = {
  category: '#F5820D',    // orange, sections
  leaf: '#111111',        // navy blue, items
  me: '#111111',
  meRing: '#F5820D',
  highlight: '#F5820D',
  fontBody: '"DM Sans", sans-serif',
  fontDisplay: '"Syne", sans-serif',
};
export const THEMES = {
  dark: {
    ...shared,
    bg: '#0B0B0C',
    leafGlow: '#D4D4D8',  // light blue rim so navy items read on navy
    meText: '#F4F4F5',
    label: '#F4F4F5',
    labelSoft: '#A1A1AA',
    link: 'rgba(240,244,248,0.28)',
    linkMain: 'rgba(245,130,13,0.55)',
    linkDim: 'rgba(240,244,248,0.05)',
    linkCross: '#D4D4D8',
    orbit: '#D4D4D8',     // the circles the sections travel on
  },
  light: {
    ...shared,
    bg: '#FFFFFF',
    leafGlow: '#111111',
    meText: '#F4F4F5',
    label: '#0B0B0C',
    labelSoft: '#52525B',
    link: 'rgba(11,11,12,0.22)',
    linkMain: 'rgba(245,130,13,0.6)',
    linkDim: 'rgba(11,11,12,0.05)',
    linkCross: '#111111',
    orbit: '#111111',
  },
};
// phones get one 3D object behind the whole page (same condition in scenes.css)
export const PHONE = matchMedia('(max-width: 600px), (max-width: 950px) and (pointer: coarse)').matches;
