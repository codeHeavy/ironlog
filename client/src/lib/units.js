const KG_TO_LB = 2.2046226218;

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function toDisplayWeight(kg, unit = 'kg') {
  if (kg === '' || kg === null || kg === undefined) return '';
  const n = Number(kg);
  if (Number.isNaN(n)) return '';
  if (unit === 'lbs') return Math.round(n * KG_TO_LB * 10) / 10;
  return Math.round(n * 10) / 10;
}

export function fromDisplayWeight(val, unit = 'kg') {
  if (val === '' || val === null || val === undefined) return 0;
  const n = Number(val);
  if (Number.isNaN(n) || n < 0) return 0;
  if (unit === 'lbs') return Math.round((n / KG_TO_LB) * 1000) / 1000;
  return Math.round(n * 1000) / 1000;
}

export function formatWeight(kg, unit = 'kg') {
  const val = toDisplayWeight(kg || 0, unit);
  return `${val} ${unit}`;
}

export function formatVolume(kg, unit = 'kg') {
  const val = Math.round(toDisplayWeight(kg || 0, unit));
  return `${val.toLocaleString()} ${unit}`;
}

export function epley1RM(weightKg, reps) {
  const w = Number(weightKg) || 0;
  const r = Number(reps) || 0;
  if (!w || !r) return 0;
  if (r === 1) return w;
  return w * (1 + r / 30);
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}

export function formatClock(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateShort(ts) {
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export function formatDateTime(ts) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function computeTotals(exercises = []) {
  let totalVolume = 0;
  let totalSets = 0;
  for (const ex of exercises) {
    for (const s of ex.sets || []) {
      if (s.completed) {
        totalSets += 1;
        totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
      }
    }
  }
  return { totalVolume: Math.round(totalVolume * 100) / 100, totalSets };
}
