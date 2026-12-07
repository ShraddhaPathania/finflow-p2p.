export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number, alwaysShowDecimals = false): string {
  const rounded = round2(amount);
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.005;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: alwaysShowDecimals || !isWhole ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatIndianNumber(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(round2(value));
}

export function getTodayISO(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function addDays(isoDate: string, days: number): string {
  const dt = parseISODate(isoDate);
  dt.setUTCDate(dt.getUTCDate() + days);
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function diffDays(laterIso: string, earlierIso: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round(
    (parseISODate(laterIso).getTime() - parseISODate(earlierIso).getTime()) /
      msPerDay,
  );
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthIdx = Number(m) - 1;
  return `${d} ${months[monthIdx] ?? m} ${y}`;
}
