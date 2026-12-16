import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { COMPANY } from './config';

// The look of every printed paper (payslips, letters, receipts), set by the
// company under Company & branding -> Papers. Stored in companies.documents:
// { layout, signer_name, signer_title, signature_path, stamp_path, footer }.

export const PAPER_BUCKET = 'company-files';

export const PAPER_LAYOUTS = [
  { id: 'classic', label: 'Classic' },
  { id: 'modern', label: 'Modern' },
  { id: 'minimal', label: 'Minimal' }
];

export function paperSettings(documents = COMPANY.documents) {
  const d = documents && typeof documents === 'object' ? documents : {};
  return {
    layout: PAPER_LAYOUTS.some((l) => l.id === d.layout) ? d.layout : 'classic',
    signer_name: d.signer_name || '',
    signer_title: d.signer_title || '',
    signature_path: d.signature_path || '',
    stamp_path: d.stamp_path || '',
    footer: d.footer || ''
  };
}

// Signature and stamp pictures are private: open them with a short-lived link
// (kept for 50 minutes of its hour, then asked for again).
const LINK_SECONDS = 3600;
const signedUrls = new Map(); // path -> { url, until }
const cached = (path) => {
  const hit = path && signedUrls.get(path);
  return hit && hit.until > Date.now() ? hit.url : '';
};

export function useCompanyFile(path) {
  const [loaded, setLoaded] = useState({ path: '', url: '' });
  useEffect(() => {
    if (!path || cached(path)) return undefined;
    let alive = true;
    supabase.storage
      .from(PAPER_BUCKET)
      .createSignedUrl(path, LINK_SECONDS)
      .then(({ data }) => {
        if (!data?.signedUrl) return;
        signedUrls.set(path, { url: data.signedUrl, until: Date.now() + (LINK_SECONDS - 600) * 1000 });
        if (alive) setLoaded({ path, url: data.signedUrl });
      });
    return () => {
      alive = false;
    };
  }, [path]);
  if (!path) return '';
  return cached(path) || (loaded.path === path ? loaded.url : '');
}
