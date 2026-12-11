// Local YYYY-MM-DD (not UTC), so "today" matches the user's own clock.
export const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Number of calendar days from start to end, counting both days.
export const daysInclusive = (start, end) => {
  if (!start || !end) return 0;
  const diff = (new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000;
  return diff < 0 ? 0 : Math.round(diff) + 1;
};

export const formatTime = (value) =>
  value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--';

export const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-GB') : '--');

export const formatDuration = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
};

// Days until a date (negative = already passed). Null if no date.
export const daysUntil = (value) => {
  if (!value) return null;
  return Math.ceil((new Date(value) - new Date()) / 86400000);
};

// "5 min ago", "yesterday", "3 days ago", then a short date.
export const timeAgo = (value) => {
  if (!value) return '';
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? 'yesterday' : `${days} days ago`;
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
