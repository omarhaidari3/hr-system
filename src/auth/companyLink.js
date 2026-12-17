import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { COMPANY } from '../lib/config';
import { applyBrand } from '../lib/brand';

// Each company's own sign-in link: <site>/c/<slug>. Opening it shows the sign-in
// page with that company's name, logo and colours. Kept only for this visit
// (sessionStorage): the device never remembers a company for the next person.
const KEY = 'hr-company-link';
const LOAD_TIMEOUT_MS = 5000;

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

// "Gulf Star Trading LLC" -> "gulf-star-trading"
export function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\b(llc|l\.l\.c|ltd|inc|fze|fzco|fz-llc|co)\b\.?/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

// True when this visit came through a company's sign-in link (so it goes
// straight to that company's sign-in, not the homepage).
export const hasCompanyLink = () => Boolean(sessionStorage.getItem(KEY)) || /^\/c\//.test(window.location.pathname);

export const companyLinkUrl = (slug) => `${window.location.origin}/c/${slug}`;

const slugInPath = () => window.location.pathname.match(/^\/c\/([a-z0-9-]+)\/?$/i)?.[1]?.toLowerCase() || null;

async function loadBranding(slug) {
  const timeout = new Promise((resolve) => setTimeout(() => resolve({ data: null, error: 'timeout' }), LOAD_TIMEOUT_MS));
  const { data, error } = await Promise.race([supabase.rpc('company_by_slug', { p_slug: slug }), timeout]);
  if (error) return null; // keep the link; maybe the server is just slow
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return false;
  COMPANY.name = row.name || COMPANY.name;
  COMPANY.address = row.address || '';
  COMPANY.logo_url = row.logo_url || null;
  COMPANY.fromLink = true;
  applyBrand(row.brand_color);
  return true;
}

// Signed out: dress the sign-in pages in the look of the company whose link was opened.
// Returns false while that is still loading.
export function usePublicBranding(active) {
  const slug = active ? slugInPath() || sessionStorage.getItem(KEY) : null;
  const [loadedFor, setLoadedFor] = useState(null);

  useEffect(() => {
    if (!slug) return undefined;
    let alive = true;
    loadBranding(slug).then((found) => {
      if (found === true) sessionStorage.setItem(KEY, slug);
      if (found === false) sessionStorage.removeItem(KEY); // no such company (any more)
      if (alive) setLoadedFor(slug);
    });
    return () => {
      alive = false;
    };
  }, [slug]);

  return !slug || loadedFor === slug;
}
