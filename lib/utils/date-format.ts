/**
 * Format date to Czech locale (DD.MM.YYYY)
 */
export function formatDateCzech(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  return dateObj.toLocaleDateString('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Format date to ISO string for database (YYYY-MM-DD)
 */
export function formatDateISO(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  return dateObj.toISOString().split('T')[0];
}

/**
 * Parse Czech date string (DD.MM.YYYY) to Date object
 */
export function parseCzechDate(dateStr: string): Date | null {
  const parts = dateStr.split('.');

  if (parts.length !== 3) {
    return null;
  }

  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed
  const year = parseInt(parts[2], 10);

  if (isNaN(day) || isNaN(month) || isNaN(year)) {
    return null;
  }

  return new Date(year, month, day);
}

/**
 * Get today's date in ISO format
 */
export function getTodayISO(): string {
  return formatDateISO(new Date());
}

/**
 * Format datetime to Czech locale with time
 */
export function formatDateTimeCzech(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  return dateObj.toLocaleString('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
