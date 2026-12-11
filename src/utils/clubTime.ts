// src/utils/clubTime.ts
// The club day is ALWAYS Vietnam time (UTC+7, no daylight saving), whatever the browser's zone is.
// Server stores UTC; day filters must carry this offset (e.g. 2026-12-10T00:00:00+07:00).
export const CLUB_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const CLUB_UTC_OFFSET = '+07:00';

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: CLUB_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}); // en-CA prints YYYY-MM-DD

/** Calendar date (YYYY-MM-DD) of an instant, in club time. Default: today at the club. */
export const clubDate = (d: Date = new Date()): string => dayFormat.format(d);

/** Club date `n` days before today at the club. */
export const clubDaysAgo = (n: number): string => {
  const [y, m, d] = clubDate().split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
};

/** Midnight of a club date as an ISO date-time with offset. `nextDay` gives the exclusive end. */
export const clubDayStartIso = (date: string, nextDay = false): string | undefined => {
  if (!date) return undefined;
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d + (nextDay ? 1 : 0))).toISOString().slice(0, 10);
  return `${day}T00:00:00${CLUB_UTC_OFFSET}`;
};
