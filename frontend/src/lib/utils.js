import { format, parseISO, differenceInDays, isValid } from 'date-fns';

export const fmt$ = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);

export const fmtPct = (n) => `${(n || 0).toFixed(1)}%`;

export const parseDate = (d) => {
  if (!d) return null;
  try {
    const dt = parseISO(d);
    return isValid(dt) ? dt : null;
  } catch { return null; }
};

export const formatDate = (d) => {
  const dt = parseDate(d);
  return dt ? format(dt, 'MMM d, yyyy') : '—';
};

export const daysUntil = (d) => {
  const dt = parseDate(d);
  if (!dt) return null;
  return differenceInDays(dt, new Date());
};

export const utilColor = (pct) => {
  if (pct >= 50) return '#ef4444';   // red
  if (pct >= 30) return '#f97316';   // orange
  if (pct >= 15) return '#eab308';   // yellow
  return '#10b981';                   // green
};

export const statusConfig = {
  on_track: { label: 'On Track', bg: 'bg-emerald-900/40', text: 'text-emerald-400', border: 'border-emerald-700/50' },
  at_risk:  { label: 'At Risk',  bg: 'bg-yellow-900/40',  text: 'text-yellow-400',  border: 'border-yellow-700/50' },
  overdue:  { label: 'Overdue',  bg: 'bg-red-900/40',     text: 'text-red-400',     border: 'border-red-700/50' },
};
