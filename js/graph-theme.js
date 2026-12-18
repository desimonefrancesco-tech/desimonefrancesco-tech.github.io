/* Colours and fonts of the 3D map, one palette per site theme. Same brand tokens as the CSS in index.html. */
const shared = {
  category: '#F5820D',    // orange, sections
  leaf: '#1A4F8A',        // navy blue, items
  me: '#1A4F8A',
  meRing: '#F5820D',
  highlight: '#F5820D',
  fontBody: '"DM Sans", sans-serif',
  fontDisplay: '"Syne", sans-serif',
};
export const THEMES = {
  dark: {
    ...shared,
    bg: '#0A1628',
    leafGlow: '#68B5E8',  // light blue rim so navy items read on navy
    meText: '#F0F4F8',
    label: '#F0F4F8',
    labelSoft: '#9BA3AE',
    link: 'rgba(240,244,248,0.28)',
    linkMain: 'rgba(245,130,13,0.55)',
    linkDim: 'rgba(240,244,248,0.05)',
    linkCross: '#68B5E8',
    orbit: '#68B5E8',     // the circles the sections travel on
  },
  light: {
    ...shared,
    bg: '#FFFFFF',
    leafGlow: '#1A4F8A',
    meText: '#F0F4F8',
    label: '#0A1628',
    labelSoft: '#475569',
    link: 'rgba(10,22,40,0.22)',
    linkMain: 'rgba(245,130,13,0.6)',
    linkDim: 'rgba(10,22,40,0.05)',
    linkCross: '#1A4F8A',
    orbit: '#1A4F8A',
  },
};
