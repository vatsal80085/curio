import { format, isToday, isYesterday, parseISO } from 'date-fns';

export function todayIso(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function safeParseDate(value?: string): Date | null {
  if (!value) return null;
  try {
    const d = value.length === 10 ? parseISO(`${value}T00:00:00`) : parseISO(value);
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

export function formatShortDate(value?: string): string {
  const d = safeParseDate(value);
  if (!d) return '';
  return format(d, 'MMM d, yyyy');
}

export function formatRelativeDay(value?: string): string {
  const d = safeParseDate(value);
  if (!d) return '';
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'MMM d, yyyy');
}

export function formatLongDate(date: Date = new Date()): string {
  return format(date, 'EEEE, MMMM d, yyyy');
}

export function formatMonthYear(value: string): string {
  const d = safeParseDate(value);
  if (!d) return '';
  return format(d, 'MMMM yyyy');
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return 'Quiet hours';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 22) return 'Good evening';
  return 'Late evening';
}

export function getEntrySortDate(entry: {
  completionDate?: string;
  startDate?: string;
  createdAt: string;
}): string {
  return entry.completionDate || entry.startDate || entry.createdAt.slice(0, 10);
}
