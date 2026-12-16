import { addDays, addHours, format } from 'date-fns';
import type { Event } from '@/features/events/schema';
import { hasExplicitTime, parseCancunDate } from '@/lib/timezone';

type CalendarEvent = Pick<
  Event,
  'id' | 'name' | 'description' | 'venueName' | 'startDate' | 'endDate'
>;

// No endDate on a timed event doesn't mean "all day" (that's the no-explicit-time
// case) — it just means the Sheet never recorded one, so assume a typical duration.
const DEFAULT_DURATION_HOURS = 2;

function toUtcCompact(date: Date): string {
  // TZDate overrides toISOString() to print *its own zone's* wall-clock time
  // with a (misleading) trailing "Z", not the true UTC instant — unlike
  // getTime(), which stays correct. Re-wrap in a plain Date first so
  // toISOString() here really does mean UTC.
  const utc = new Date(date.getTime());
  return `${utc.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
}

function toCompactDate(dateString: string): string {
  return dateString.slice(0, 10).replaceAll('-', '');
}

// Google Calendar and the .ics format both use an *exclusive* end date for
// all-day events — the day after the last day the event actually occupies.
function allDayEndExclusive(lastDayDateString: string): string {
  return format(addDays(parseCancunDate(lastDayDateString), 1), 'yyyy-MM-dd');
}

function getCalendarRange(event: Pick<Event, 'startDate' | 'endDate'>): {
  allDay: boolean;
  start: string;
  end: string;
} {
  if (!hasExplicitTime(event.startDate)) {
    return {
      allDay: true,
      start: toCompactDate(event.startDate),
      end: toCompactDate(allDayEndExclusive(event.endDate ?? event.startDate)),
    };
  }

  const start = parseCancunDate(event.startDate);
  const end = event.endDate
    ? parseCancunDate(event.endDate)
    : addHours(start, DEFAULT_DURATION_HOURS);

  return { allDay: false, start: toUtcCompact(start), end: toUtcCompact(end) };
}

export function buildGoogleCalendarUrl(event: CalendarEvent): string {
  const { start, end } = getCalendarRange(event);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.name,
    details: event.description,
    location: event.venueName,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}&dates=${start}/${end}`;
}

function escapeIcsText(text: string): string {
  return text
    .replaceAll('\\', '\\\\')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
    .replaceAll('\n', '\\n');
}

export function buildIcsContent(event: CalendarEvent): string {
  const { allDay, start, end } = getCalendarRange(event);
  const dtStart = allDay ? `DTSTART;VALUE=DATE:${start}` : `DTSTART:${start}`;
  const dtEnd = allDay ? `DTEND;VALUE=DATE:${end}` : `DTEND:${end}`;

  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Eventos Cancun//ES',
      'BEGIN:VEVENT',
      `UID:${event.id}@eventos-cancun`,
      `DTSTAMP:${toUtcCompact(new Date())}`,
      dtStart,
      dtEnd,
      `SUMMARY:${escapeIcsText(event.name)}`,
      `DESCRIPTION:${escapeIcsText(event.description)}`,
      `LOCATION:${escapeIcsText(event.venueName)}`,
      'END:VEVENT',
      'END:VCALENDAR',
      // RFC 5545 requires CRLF line endings and a trailing one on the last line.
    ].join('\r\n') + '\r\n'
  );
}
