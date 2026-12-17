import { supabase } from './supabase';
import { COMPANY } from './config';
import { readableBrand } from './brand';
import { t } from '../i18n';
import { isDemo } from '../demo/demoMode';

export const MAX_LOGO_MB = 2;

// The first-time logo and colour setup (src/management/BrandSetup.jsx) shows
// once, to a new company's owner or HR admin, until they save or skip it.
export const brandSetupKey = () => `hr-brand-setup-${COMPANY.id}`;
// Not in the demo: visitors should land on the dashboard.
export const needsBrandSetup = (role) => !isDemo && ['owner', 'hr_admin'].includes(role) && !COMPANY.logo_url && !localStorage.getItem(brandSetupKey());
export const LOGO_TYPES = 'image/png,image/jpeg,image/webp';

// A problem with the chosen file, or null when it can be used.
export function logoProblem(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return t("Use a PNG, JPG or WebP image.");
  if (file.size > MAX_LOGO_MB * 1024 * 1024) return t("Files must be under {v0} MB.", { v0: MAX_LOGO_MB });
  return null;
}

// Uploads the logo; returns { url } or { error }.
export async function uploadLogo(file) {
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
  const path = `${COMPANY.id}/logo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('company-logos').upload(path, file, { contentType: file.type });
  if (error) return { error: error.message };
  return { url: supabase.storage.from('company-logos').getPublicUrl(path).data.publicUrl };
}

// The logo's main colour, made readable for white text, or null when the logo
// has no real colour (black, white or grey only). Worked out in the browser.
export async function colourFromLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
    const size = 72;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;

    // Group the coloured pixels by hue; the biggest group wins.
    const groups = new Map();
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, a] = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
      if (a < 160) continue;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const light = (max + min) / 510;
      const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
      if (sat < 0.22 || light > 0.93 || light < 0.07) continue; // white, black or grey
      let hue;
      if (max === r) hue = ((g - b) / (max - min) + 6) % 6;
      else if (max === g) hue = (b - r) / (max - min) + 2;
      else hue = (r - g) / (max - min) + 4;
      const key = Math.round(hue * 4) % 24;
      const group = groups.get(key) || { weight: 0, r: 0, g: 0, b: 0 };
      const w = sat;
      group.weight += w;
      group.r += r * w;
      group.g += g * w;
      group.b += b * w;
      groups.set(key, group);
    }
    const best = [...groups.values()].sort((a, b) => b.weight - a.weight)[0];
    if (!best || best.weight < 12) return null;
    const hex = `#${[best.r, best.g, best.b].map((v) => Math.round(v / best.weight).toString(16).padStart(2, '0')).join('')}`;
    return readableBrand(hex);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
