import { buildGoogleCalendarUrl, buildIcsContent } from '@/features/events/utils/calendarLinks';

const baseEvent = {
  id: 'cine-bajo-las-estrellas-k3f9',
  name: 'Cine bajo las estrellas',
  description: 'Proyección al aire libre de clásicos del cine mexicano.',
  venueName: 'Parque Kabah',
};

describe('buildGoogleCalendarUrl', () => {
  it('converts a timed event with no endDate to a 2-hour UTC range', () => {
    const url = new URL(buildGoogleCalendarUrl({ ...baseEvent, startDate: '2027-02-12T20:00' }));

    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('text')).toBe(baseEvent.name);
    expect(url.searchParams.get('location')).toBe(baseEvent.venueName);
    // 20:00 in Cancún (UTC-5) is 01:00 UTC the next day.
    expect(url.searchParams.get('dates')).toBe('20270213T010000Z/20270213T030000Z');
  });

  it('uses the exact endDate when one is given, instead of the default duration', () => {
    const url = new URL(
      buildGoogleCalendarUrl({
        ...baseEvent,
        startDate: '2027-02-12T19:00',
        endDate: '2027-02-12T23:00',
      }),
    );

    expect(url.searchParams.get('dates')).toBe('20270213T000000Z/20270213T040000Z');
  });

  it('treats a date-only startDate as a one-day all-day event', () => {
    const url = new URL(buildGoogleCalendarUrl({ ...baseEvent, startDate: '2026-12-20' }));

    // All-day ranges are exclusive on the end: the day after the last day.
    expect(url.searchParams.get('dates')).toBe('20261220/20261221');
  });

  it('extends the all-day range through a date-only endDate', () => {
    const url = new URL(
      buildGoogleCalendarUrl({ ...baseEvent, startDate: '2026-12-20', endDate: '2026-12-22' }),
    );

    expect(url.searchParams.get('dates')).toBe('20261220/20261223');
  });
});

describe('buildIcsContent', () => {
  it('builds a VEVENT block with CRLF line endings and the right UTC range', () => {
    const ics = buildIcsContent({ ...baseEvent, startDate: '2027-02-12T20:00' });
    const lines = ics.split('\r\n');

    expect(ics.replaceAll('\r\n', '')).not.toContain('\n');
    expect(lines).toContain('BEGIN:VCALENDAR');
    expect(lines).toContain(`UID:${baseEvent.id}@eventos-cancun`);
    expect(lines).toContain('DTSTART:20270213T010000Z');
    expect(lines).toContain('DTEND:20270213T030000Z');
    expect(lines).toContain(`SUMMARY:${baseEvent.name}`);
    expect(lines).toContain(`LOCATION:${baseEvent.venueName}`);
    expect(lines).toContain('END:VCALENDAR');
  });

  it('marks a date-only event as an all-day VALUE=DATE range', () => {
    const ics = buildIcsContent({ ...baseEvent, startDate: '2026-12-20' });
    const lines = ics.split('\r\n');

    expect(lines).toContain('DTSTART;VALUE=DATE:20261220');
    expect(lines).toContain('DTEND;VALUE=DATE:20261221');
  });

  it('escapes commas, semicolons and newlines in free-text fields', () => {
    const ics = buildIcsContent({
      ...baseEvent,
      description: 'Entrada libre; trae tu cobija.\nFood trucks, música en vivo.',
      startDate: '2027-02-12T20:00',
    });

    expect(ics).toContain(
      'DESCRIPTION:Entrada libre\\; trae tu cobija.\\nFood trucks\\, música en vivo.',
    );
  });
});
