// Company colours. The whole app is drawn with the brand-50 … brand-950 shades,
// so changing those CSS variables re-colours every button, header and badge.
const SHADES = {
  50: ['white', 6],
  100: ['white', 12],
  200: ['white', 25],
  300: ['white', 45],
  400: ['white', 70],
  500: ['white', 87],
  600: null, // the colour itself
  700: ['black', 82],
  800: ['black', 66],
  900: ['black', 54],
  950: ['black', 30]
};

export const isHexColor = (value) => /^#[0-9a-f]{6}$/i.test(String(value || ''));

// Ready-made colours to pick from (the first is the app's own).
export const BRAND_PRESETS = ['#1F5FAD', '#0F766E', '#334155', '#4338CA', '#A52A2A', '#B45309', '#4D7C0F', '#BE185D'];

export function applyBrand(color) {
  const root = document.documentElement.style;
  if (!isHexColor(color)) {
    Object.keys(SHADES).forEach((shade) => root.removeProperty(`--color-brand-${shade}`));
    return;
  }
  for (const [shade, mix] of Object.entries(SHADES)) {
    root.setProperty(`--color-brand-${shade}`, mix ? `color-mix(in oklab, ${color} ${mix[1]}%, ${mix[0]})` : color);
  }
}

// ---------------------------------------------------------------------------
// More design choices: font, text colour, background, corners, side panel,
// textures and the heading underline. Stored in companies.theme as
// { font, text, background, corners, panel, texture, underline }; anything
// missing keeps the app's own look (the first option of each).
// ---------------------------------------------------------------------------
const SHADE_KEYS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const scale = (hexes) => Object.fromEntries(SHADE_KEYS.map((k, i) => [k, hexes[i]]));

const ARABIC_SANS = '"IBM Plex Sans Arabic"';
const ARABIC_SERIF = '"Noto Naskh Arabic Variable"';

// The first choice of each list is the app's own look (set in index.css).
// "Classic" brings back the earlier paper-and-ink style.
const PLEX = `"IBM Plex Sans Variable", ${ARABIC_SANS}, ui-sans-serif, system-ui, sans-serif`;
export const THEME_FONTS = [
  { id: 'modern', label: 'Modern', sans: null, display: null, mono: null, sample: '"Inter Variable", sans-serif' },
  { id: 'classic', label: 'Classic', sans: PLEX, display: `"Source Serif 4 Variable", ${ARABIC_SERIF}, ui-serif, Georgia, serif`, mono: `"IBM Plex Mono", ${ARABIC_SANS}, ui-monospace, monospace`, sample: '"Source Serif 4 Variable", serif' },
  { id: 'friendly', label: 'Friendly', sans: `"Nunito Variable", ${ARABIC_SANS}, ui-rounded, system-ui, sans-serif`, display: `"Nunito Variable", ${ARABIC_SANS}, ui-rounded, sans-serif`, mono: `"Nunito Variable", ${ARABIC_SANS}, sans-serif`, sample: '"Nunito Variable", sans-serif' },
  { id: 'elegant', label: 'Elegant', sans: null, display: `"Playfair Display Variable", ${ARABIC_SERIF}, Georgia, serif`, mono: null, sample: '"Playfair Display Variable", serif' },
  { id: 'plex', label: 'Technical', sans: PLEX, display: PLEX, mono: null, sample: '"IBM Plex Sans Variable", sans-serif' },
  { id: 'simple', label: 'Simple', sans: `system-ui, ${ARABIC_SANS}, "Segoe UI", Roboto, sans-serif`, display: `system-ui, ${ARABIC_SANS}, "Segoe UI", Roboto, sans-serif`, mono: `system-ui, ${ARABIC_SANS}, "Segoe UI", Roboto, sans-serif`, sample: 'system-ui, sans-serif' }
];

// Text and line colours (the "ink" shades). null = the app's own cool grey.
export const THEME_TEXT = [
  { id: 'cool', label: 'Cool grey', swatch: '#1d2939', shades: null },
  { id: 'neutral', label: 'Neutral grey', swatch: '#262626', shades: scale(['#fafafa', '#f5f5f5', '#e5e5e5', '#d4d4d4', '#a3a3a3', '#737373', '#525252', '#404040', '#262626', '#171717', '#0a0a0a']) },
  { id: 'slate', label: 'Slate blue', swatch: '#1e293b', shades: scale(['#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b', '#475569', '#334155', '#1e293b', '#0f172a', '#020617']) },
  { id: 'stone', label: 'Stone', swatch: '#292524', shades: scale(['#fafaf9', '#f5f5f4', '#e7e5e4', '#d6d3d1', '#a8a29e', '#78716c', '#57534e', '#44403c', '#292524', '#1c1917', '#0c0a09']) },
  { id: 'warm', label: 'Warm brown', swatch: '#342e28', shades: scale(['#f8f6f3', '#efebe6', '#e2dcd4', '#cbc2b7', '#a39889', '#7d7265', '#5f564b', '#4a423a', '#342e28', '#241f1b', '#15120f']) },
  { id: 'brand', label: 'Main colour', swatch: null, shades: 'brand' }
];

// Page and card backgrounds (the "cream" shades). null = light grey page, white cards.
export const THEME_BACKGROUNDS = [
  { id: 'light', label: 'Light grey', shades: null, swatch: '#f5f6f8' },
  { id: 'white', label: 'White', shades: { 50: '#ffffff', 100: '#ffffff', 200: '#f2f4f7', 300: '#e4e7ec', 400: '#d0d5dd' }, swatch: '#ffffff' },
  { id: 'cream', label: 'Cream paper', shades: { 50: '#fcfaf7', 100: '#f7f2eb', 200: '#f2ebe2', 300: '#e8ddcf', 400: '#d9c9b6' }, swatch: '#f2ebe2' },
  { id: 'mint', label: 'Mint', shades: { 50: '#fbfdfc', 100: '#eef5f1', 200: '#e3ede7', 300: '#d3e2d9', 400: '#bcd2c5' }, swatch: '#e3ede7' },
  { id: 'blush', label: 'Blush', shades: { 50: '#fffbfb', 100: '#f9f0ef', 200: '#f3e6e4', 300: '#e9d6d3', 400: '#dbc0bc' }, swatch: '#f3e6e4' }
];

export const THEME_CORNERS = [
  { id: 'standard', label: 'Standard', radius: null, preview: '8px' },
  { id: 'small', label: 'Small', radius: ['0.25rem', '0.3rem', '0.375rem', '0.5rem', '0.625rem'], preview: '4px' },
  { id: 'sharp', label: 'Sharp', radius: ['0', '0', '0', '0', '0'], preview: '0' },
  { id: 'round', label: 'Round', radius: ['0.75rem', '1rem', '1.25rem', '1.5rem', '2rem'], preview: '18px' }
];
const RADIUS_KEYS = ['md', 'lg', 'xl', '2xl', '3xl'];

// The coloured side menu and header.
export const THEME_PANELS = [
  { id: 'brand', label: 'Deep main colour' },
  { id: 'bright', label: 'Bright main colour' },
  { id: 'dark', label: 'Dark' }
];

export const DEFAULT_THEME = { font: 'modern', text: 'cool', background: 'light', corners: 'standard', panel: 'brand', texture: false, underline: false, statusColours: false };

// The earlier paper-and-ink style, one click away.
export const CLASSIC_THEME = { font: 'classic', text: 'warm', background: 'cream', corners: 'small', panel: 'brand', texture: true, underline: true, statusColours: true };

const pick = (list, id) => list.find((o) => o.id === id) || list[0];

export function normalizeTheme(theme) {
  const t = theme && typeof theme === 'object' ? theme : {};
  return {
    font: pick(THEME_FONTS, t.font).id,
    text: pick(THEME_TEXT, t.text).id,
    background: pick(THEME_BACKGROUNDS, t.background).id,
    corners: pick(THEME_CORNERS, t.corners).id,
    panel: pick(THEME_PANELS, t.panel).id,
    texture: t.texture === true,
    underline: t.underline === true,
    statusColours: t.statusColours === true
  };
}

export function applyTheme(theme, brandColor) {
  const th = normalizeTheme(theme);
  const html = document.documentElement;
  const root = html.style;
  const setOrClear = (name, value) => (value ? root.setProperty(name, value) : root.removeProperty(name));

  const font = pick(THEME_FONTS, th.font);
  setOrClear('--font-sans', font.sans);
  setOrClear('--font-display', font.display);
  setOrClear('--font-mono', font.mono);

  const text = pick(THEME_TEXT, th.text);
  const neutral = THEME_TEXT.find((o) => o.id === 'neutral').shades;
  const tint = isHexColor(brandColor) ? brandColor : BRAND_PRESETS[0];
  for (const k of SHADE_KEYS) {
    let value = null;
    if (text.shades === 'brand') value = `color-mix(in oklab, ${tint} ${k <= 200 ? 6 : k <= 500 ? 14 : 20}%, ${neutral[k]})`;
    else if (text.shades) value = text.shades[k];
    setOrClear(`--color-ink-${k}`, value);
  }

  const background = pick(THEME_BACKGROUNDS, th.background);
  for (const k of [50, 100, 200, 300, 400]) setOrClear(`--color-cream-${k}`, background.shades?.[k]);

  const corners = pick(THEME_CORNERS, th.corners);
  RADIUS_KEYS.forEach((key, i) => setOrClear(`--radius-${key}`, corners.radius?.[i]));

  html.dataset.panel = th.panel;
  html.dataset.texture = th.texture ? 'on' : 'off';
  html.dataset.underline = th.underline ? 'on' : 'off';
  html.dataset.status = th.statusColours ? 'colour' : 'single';
}
