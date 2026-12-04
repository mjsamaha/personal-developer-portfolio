const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CALENDAR_DATE = /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/;

// Display helpers tolerate bad input; the backend validators are what reject it on save.
export function formatCalendarDate(value: string): string {
  const match = CALENDAR_DATE.exec(value);
  if (!match) {
    return value;
  }

  const month = MONTHS[Number(match[2]) - 1];
  return match[3] ? `${Number(match[3])} ${month} ${match[1]}` : `${month} ${match[1]}`;
}

export function formatDateRange(
  start: string | undefined,
  end: string | undefined,
  options: { presentWhenOpen?: boolean } = {},
): string | undefined {
  if (start && end) {
    return `${formatCalendarDate(start)} – ${formatCalendarDate(end)}`;
  }
  if (start) {
    return options.presentWhenOpen
      ? `${formatCalendarDate(start)} – Present`
      : formatCalendarDate(start);
  }
  if (end) {
    return formatCalendarDate(end);
  }
  return undefined;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// A year-month expiry is valid through the last day of that month.
function lastValidDay(value: string): string | undefined {
  const match = CALENDAR_DATE.exec(value);
  if (!match) {
    return undefined;
  }
  if (match[3]) {
    return value;
  }

  const lastDay = new Date(Date.UTC(Number(match[1]), Number(match[2]), 0)).getUTCDate();
  return `${value}-${String(lastDay).padStart(2, "0")}`;
}

// `today` is an ISO date (YYYY-MM-DD); expiry is computed at render time and never stored.
export function isExpired(expiresDate: string | undefined, today: string): boolean {
  if (!expiresDate) {
    return false;
  }

  const lastDay = lastValidDay(expiresDate);
  return lastDay !== undefined && lastDay < today;
}
