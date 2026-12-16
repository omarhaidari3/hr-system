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
export const BRAND_PRESETS = ['#A52A2A', '#1F4E79', '#0F766E', '#4D7C0F', '#B45309', '#6D28D9', '#BE185D', '#334155'];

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

export const THEME_FONTS = [
  {
    id: 'classic',
    label: 'Classic',
    sans: null,
    display: null,
    sample: '"Source Serif 4 Variable", serif'
  },
  {
    id: 'modern',
    label: 'Modern',
    sans: `"Inter Variable", ${ARABIC_SANS}, ui-sans-serif, system-ui, sans-serif`,
    display: `"Inter Variable", ${ARABIC_SANS}, ui-sans-serif, sans-serif`,
    sample: '"Inter Variable", sans-serif'
  },
  {
    id: 'friendly',
    label: 'Friendly',
    sans: `"Nunito Variable", ${ARABIC_SANS}, ui-rounded, system-ui, sans-serif`,
    display: `"Nunito Variable", ${ARABIC_SANS}, ui-rounded, sans-serif`,
    sample: '"Nunito Variable", sans-serif'
  },
  {
    id: 'elegant',
    label: 'Elegant',
    sans: `"Inter Variable", ${ARABIC_SANS}, ui-sans-serif, system-ui, sans-serif`,
    display: `"Playfair Display Variable", ${ARABIC_SERIF}, Georgia, serif`,
    sample: '"Playfair Display Variable", serif'
  },
  {
    id: 'simple',
    label: 'Simple',
    sans: `system-ui, ${ARABIC_SANS}, "Segoe UI", Roboto, sans-serif`,
    display: `system-ui, ${ARABIC_SANS}, "Segoe UI", Roboto, sans-serif`,
    sample: 'system-ui, sans-serif'
  }
];

// Text and line colours (the "ink" shades). null = the app's own warm brown.
export const THEME_TEXT = [
  { id: 'warm', label: 'Warm brown', swatch: '#342e28', shades: null },
  {
    id: 'stone',
    label: 'Stone',
    swatch: '#292524',
    shades: scale(['#fafaf9', '#f5f5f4', '#e7e5e4', '#d6d3d1', '#a8a29e', '#78716c', '#57534e', '#44403c', '#292524', '#1c1917', '#0c0a09'])
  },
  {
    id: 'neutral',
    label: 'Neutral grey',
    swatch: '#262626',
    shades: scale(['#fafafa', '#f5f5f5', '#e5e5e5', '#d4d4d4', '#a3a3a3', '#737373', '#525252', '#404040', '#262626', '#171717', '#0a0a0a'])
  },
  {
    id: 'cool',
    label: 'Cool grey',
    swatch: '#1f2937',
    shades: scale(['#f9fafb', '#f3f4f6', '#e5e7eb', '#d1d5db', '#9ca3af', '#6b7280', '#4b5563', '#374151', '#1f2937', '#111827', '#030712'])
  },
  {
    id: 'slate',
    label: 'Slate blue',
    swatch: '#1e293b',
    shades: scale(['#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b', '#475569', '#334155', '#1e293b', '#0f172a', '#020617'])
  },
  { id: 'brand', label: 'Main colour', swatch: null, shades: 'brand' }
];

// Page and card backgrounds (the "cream" shades). null = cream paper.
export const THEME_BACKGROUNDS = [
  { id: 'cream', label: 'Cream paper', shades: null, swatch: '#f2ebe2' },
  {
    id: 'white',
    label: 'White',
    shades: {
      50: '#ffffff',
      100: '#f7f7f7',
      200: '#efefef',
      300: '#e4e4e4',
      400: '#d4d4d4'
    },
    swatch: '#ffffff'
  },
  {
    id: 'grey',
    label: 'Cool grey',
    shades: {
      50: '#ffffff',
      100: '#f1f4f8',
      200: '#e7ebf1',
      300: '#dbe1e9',
      400: '#c6cfdb'
    },
    swatch: '#e7ebf1'
  },
  {
    id: 'mint',
    label: 'Mint',
    shades: {
      50: '#fbfdfc',
      100: '#eef5f1',
      200: '#e3ede7',
      300: '#d3e2d9',
      400: '#bcd2c5'
    },
    swatch: '#e3ede7'
  },
  {
    id: 'blush',
    label: 'Blush',
    shades: {
      50: '#fffbfb',
      100: '#f9f0ef',
      200: '#f3e6e4',
      300: '#e9d6d3',
      400: '#dbc0bc'
    },
    swatch: '#f3e6e4'
  }
];

export const THEME_CORNERS = [
  { id: 'standard', label: 'Standard', radius: null, preview: '4px' },
  {
    id: 'sharp',
    label: 'Sharp',
    radius: ['0', '0', '0', '0', '0'],
    preview: '0'
  },
  {
    id: 'soft',
    label: 'Soft',
    radius: ['0.5rem', '0.625rem', '0.75rem', '1rem', '1.25rem'],
    preview: '10px'
  },
  {
    id: 'round',
    label: 'Round',
    radius: ['0.75rem', '1rem', '1.25rem', '1.5rem', '2rem'],
    preview: '18px'
  }
];
const RADIUS_KEYS = ['md', 'lg', 'xl', '2xl', '3xl'];

// The coloured side menu and header.
export const THEME_PANELS = [
  { id: 'brand', label: 'Deep main colour' },
  { id: 'bright', label: 'Bright main colour' },
  { id: 'dark', label: 'Dark' }
];

export const DEFAULT_THEME = {
  font: 'classic',
  text: 'warm',
  background: 'cream',
  corners: 'standard',
  panel: 'brand',
  texture: true,
  underline: true
};

const pick = (list, id) => list.find((o) => o.id === id) || list[0];

export function normalizeTheme(theme) {
  const t = theme && typeof theme === 'object' ? theme : {};
  return {
    font: pick(THEME_FONTS, t.font).id,
    text: pick(THEME_TEXT, t.text).id,
    background: pick(THEME_BACKGROUNDS, t.background).id,
    corners: pick(THEME_CORNERS, t.corners).id,
    panel: pick(THEME_PANELS, t.panel).id,
    texture: t.texture !== false,
    underline: t.underline !== false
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
}
