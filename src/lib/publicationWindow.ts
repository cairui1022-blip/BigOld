export const PUBLICATION_TIME_ZONE = 'Asia/Shanghai';

const publicationDateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: PUBLICATION_TIME_ZONE,
});

export function publicationDate(date: Date) {
  return publicationDateFormatter.format(date);
}

export function publicationWindow(days: number, now = new Date()) {
  const day = publicationDate(now);
  const start = new Date(`${day}T00:00:00+08:00`);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { start, end: now, timeZone: PUBLICATION_TIME_ZONE };
}
