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
