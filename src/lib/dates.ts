const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function isValidIsoDate(iso?: string | null): iso is string {
  if (!iso || !ISO_RE.test(iso)) return false;
  const parsed = parseIsoDate(iso);
  return parsed !== null;
}

export function parseIsoDate(iso: string): Date | null {
  if (!ISO_RE.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const base = parseIsoDate(iso) ?? new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return toIsoDate(next);
}

/**
 * Inclusive day count between two YYYY-MM-DD dates (clamped to 1..maxDays).
 */
export function diffDaysInclusive(startIso: string, endIso: string, maxDays = 10): number {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b) return 1;
  const ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const raw = Math.round(ms / 86400000) + 1;
  return Math.min(maxDays, Math.max(1, raw));
}

export function rawDiffDaysInclusive(startIso: string, endIso: string): number {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b) return 1;
  const ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  return Math.round(ms / 86400000) + 1;
}

export function formatDateShort(iso?: string): string {
  if (!isValidIsoDate(iso)) return '';
  const dt = parseIsoDate(iso)!;
  return `${dt.getDate()} ${SHORT_MONTHS[dt.getMonth()]}`;
}

export function formatDateRange(startIso?: string, endIso?: string): string {
  const start = formatDateShort(startIso);
  const end = formatDateShort(endIso);
  if (start && end) return start === end ? start : `${start} – ${end}`;
  if (start) return start;
  return '';
}

export function formatDayDate(startIso: string | undefined, dayNumber: number): string {
  if (!isValidIsoDate(startIso)) return '';
  const targetIso = addDaysIso(startIso, Math.max(0, dayNumber - 1));
  const dt = parseIsoDate(targetIso);
  if (!dt) return '';
  return `${SHORT_DAYS[dt.getDay()]}, ${dt.getDate()} ${SHORT_MONTHS[dt.getMonth()]}`;
}

export function getMonthLabel(year: number, monthIndex: number): string {
  return `${FULL_MONTHS[monthIndex]} ${year}`;
}

export function getMonthCells(year: number, monthIndex: number): Array<{ iso: string; day: number; inMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const dt = new Date(year, monthIndex, -i);
    cells.push({ iso: toIsoDate(dt), day: dt.getDate(), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d);
    cells.push({ iso: toIsoDate(dt), day: d, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const nextDay = cells.length - (startWeekday + daysInMonth) + 1;
    const dt = new Date(year, monthIndex + 1, nextDay);
    cells.push({ iso: toIsoDate(dt), day: dt.getDate(), inMonth: false });
  }
  return cells;
}

export function getDefaultTripDates(days = 4): { startDate: string; endDate: string } {
  const startDate = addDaysIso(getTodayIso(), 7);
  const endDate = addDaysIso(startDate, Math.max(0, days - 1));
  return { startDate, endDate };
}
