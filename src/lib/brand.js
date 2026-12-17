// Company colour. The whole app is drawn with the brand-50 … brand-950 shades,
// so changing those CSS variables re-colours every button, header and badge.
// Everything else (cream paper, beige, green, fonts) is HR Workspace's own look
// and stays the same for every company, so every company looks professional.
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

// Safe colours to pick from (the first is the app's own). All are dark enough
// for white text on buttons.
export const BRAND_PRESETS = ['#A52A2A', '#1F5FAD', '#0F766E', '#334155', '#4338CA', '#B45309', '#4D7C0F', '#BE185D'];
export const DEFAULT_BRAND = BRAND_PRESETS[0];

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

// How bright a colour looks (0 black, 1 white), as used for readability checks.
function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// A colour white text stays readable on: too light colours (yellow, sky blue,
// light grey...) are darkened step by step until the contrast is good enough.
export function readableBrand(color) {
  if (!isHexColor(color)) return DEFAULT_BRAND;
  let rgb = toRgb(color);
  for (let i = 0; i < 20 && 1.05 / (luminance(rgb) + 0.05) < 4.6; i++) rgb = rgb.map((v) => v * 0.9);
  return toHex(rgb);
}

export function applyBrand(color) {
  const root = document.documentElement.style;
  if (!isHexColor(color)) {
    Object.keys(SHADES).forEach((shade) => root.removeProperty(`--color-brand-${shade}`));
    return;
  }
  const safe = readableBrand(color);
  for (const [shade, mix] of Object.entries(SHADES)) {
    root.setProperty(`--color-brand-${shade}`, mix ? `color-mix(in oklab, ${safe} ${mix[1]}%, ${mix[0]})` : safe);
  }
}
