const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

function monthIndex(word: string): number {
  const lower = word.toLowerCase();
  return MONTHS.findIndex((month) => lower.length >= 3 && month.startsWith(lower));
}

function iso(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

/**
 * Turns an end date as the store wrote it ("Dec 7th", "7 December", "ends 27/11", "31 Jan 2027")
 * into YYYY-MM-DD. A date with no year takes the check date's year, or next year when that
 * would put it more than six months in the past.
 * Returns null when no single date can be read, such as "this weekend" or a countdown.
 */
export function parseEndDate(ends: string | null, checkedIso: string): string | null {
  if (!ends) return null;
  const text = ends.replace(/(\d)(st|nd|rd|th)\b/gi, '$1').replace(/,/g, ' ');
  const [checkedYear] = checkedIso.split('-').map(Number);

  let day: number | null = null;
  let month = -1;
  let year: number | null = null;

  const dayFirst = text.match(/\b(\d{1,2})\s+([A-Za-z]{3,})\.?(?:\s+(\d{4}))?/);
  const monthFirst = text.match(/\b([A-Za-z]{3,})\.?\s+(\d{1,2})\b(?:\s+(\d{4}))?/);
  const numeric = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);

  if (dayFirst && monthIndex(dayFirst[2]) !== -1) {
    day = Number(dayFirst[1]);
    month = monthIndex(dayFirst[2]);
    year = dayFirst[3] ? Number(dayFirst[3]) : null;
  } else if (monthFirst && monthIndex(monthFirst[1]) !== -1) {
    day = Number(monthFirst[2]);
    month = monthIndex(monthFirst[1]);
    year = monthFirst[3] ? Number(monthFirst[3]) : null;
  } else if (numeric) {
    // Australian sites write day/month.
    day = Number(numeric[1]);
    month = Number(numeric[2]) - 1;
    year = numeric[3] ? Number(numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]) : null;
  }
  if (day === null || month < 0 || month > 11) return null;

  if (year !== null) return iso(year, month, day);
  const sameYear = iso(checkedYear, month, day);
  if (!sameYear) return null;
  // A date up to six months back is a sale that has already ended, not one next year.
  const daysBack = (Date.parse(checkedIso) - Date.parse(sameYear)) / 86_400_000;
  return daysBack <= 183 ? sameYear : iso(checkedYear + 1, month, day);
}

