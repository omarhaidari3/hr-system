import { supabase } from './supabase';
import { t } from '../i18n';

// Calls the "ai" Edge Function (supabase/functions/ai). The AI key lives only on
// Supabase's servers; the browser sends the person's sign-in, and the function
// reads data as that person, so the database rules decide what the AI can see.
export async function callAI(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke('ai', { body: { action, ...payload } });
  if (error) {
    let message = t("The AI could not answer right now. Try again shortly.");
    try {
      const body = await error.context?.json?.();
      if (body?.error) message = body.error;
    } catch {
      /* keep the general message */
    }
    if (/Failed to send a request|Function not found|404/i.test(error.message || '') && message.startsWith('The AI could not')) {
      message = t("The AI service is not set up yet.");
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

// Photos are shrunk before upload (faster, cheaper, and well within the AI's limits).
const MAX_SIDE = 1800;
const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(blob);
  });

async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  return { media_type: 'image/jpeg', blob };
}

export const MAX_PDF_MB = 12;

// Turns picked files into { name, media_type, data(base64) } for the AI.
export async function filesForAI(fileList) {
  const out = [];
  for (const file of fileList) {
    let media_type = file.type;
    let blob = file;
    if (file.type === 'application/pdf') {
      if (file.size > MAX_PDF_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_PDF_MB} MB.`);
    } else if (file.type.startsWith('image/')) {
      try {
        ({ media_type, blob } = await shrinkImage(file));
      } catch {
        throw new Error(`${file.name} could not be opened. Use a JPG or PNG photo (iPhone HEIC photos are not supported).`);
      }
    } else {
      throw new Error(`${file.name}: only photos and PDF files can be read.`);
    }
    const dataUrl = await readAsDataUrl(blob);
    out.push({ name: file.name, media_type, data: String(dataUrl).split(',')[1] });
  }
  return out;
}
