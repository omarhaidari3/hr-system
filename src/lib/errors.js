import { t } from '../i18n';
export const SERVER_UNREACHABLE =
  t("The app can't connect to its database server. Check your internet connection. If you manage this system, open your Supabase dashboard and make sure the project is running (free projects pause after a period of inactivity).");

// True when the request never reached the server (offline, wrong address, paused project).
export const isNetworkError = (err) => /failed to fetch|network|load failed|fetch failed|ERR_NAME_NOT_RESOLVED/i.test(err?.message || String(err || ''));
