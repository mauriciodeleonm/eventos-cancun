// TicketMania serves a clean schema.org JSON-LD block on every event page, so
// no DOM scraping is needed for the data itself. robots.txt disallows
// /eventos/* (the Spanish listing path) but not /events/<slug> (the real
// event pages) or /sitemap.xml; the site's only "Términos y Condiciones" are
// ticket-purchase terms (refunds, resale) and say nothing about bots/scraping.
import { makeId, guessCategory, dropCancunSegment } from './shared.mjs';

const BASE = 'https://www.ticketmania.mx';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) eventos-cancun-import/1.0';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

async function fetchEventLinks() {
  const xml = await getText(`${BASE}/sitemap.xml`);
  const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  return locs.filter((url) => url.includes('/events/') && /(^|-)cancun(-|\/|$)/i.test(url));
}

function parseEventLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const [, raw] of blocks) {
    try {
      const data = JSON.parse(raw);
      if (data['@type'] === 'Event') return data;
    } catch {
      // some blocks are template fragments, not valid JSON on their own
    }
  }
  return null;
}

// The page title, unlike the JSON-LD "name" field, doesn't mangle leading
// "¡"/"¿" into "?" (a bug in TicketMania's own feed) — extract the real name
// from there instead, stripping their fixed "Tus entradas para " prefix.
function extractName(html) {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!match) return '';
  const raw = match[1]
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^Tus entradas para\s*/i, '');
  return dropCancunSegment(raw);
}

async function fetchEventDetail(url) {
  const html = await getText(url);
  const event = parseEventLd(html);
  if (!event) return null;

  const name = extractName(html) || event.name;
  const offers = event.offers ?? {};
  const low = offers.lowPrice != null ? Number(offers.lowPrice) : null;
  const high = offers.highPrice != null ? Number(offers.highPrice) : null;
  const priceNote =
    low != null && high != null && high !== low ? `Precio entre $${low} - $${high}.` : '';

  const geo = event.location?.geo;
  const mapsUrl = geo
    ? `https://www.google.com/maps/search/?api=1&query=${geo.latitude},${geo.longitude}`
    : '';

  const text = `${name} ${event.description ?? ''}`;

  return {
    id: makeId(name),
    name,
    startDate: event.startDate ? event.startDate.slice(0, 16) : '',
    endDate: event.endDate ? event.endDate.slice(0, 16) : '',
    venueName: event.location?.name ?? '',
    mapsUrl,
    price: low ?? '',
    priceNote,
    // TicketMania's own description is an auto-generated one-liner, not real
    // copy — same situation as MisTickets, flag it for the reviewer instead.
    description: '(completa la descripción)',
    imageUrl: event.image ?? '',
    officialUrl: url,
    authorName: 'TicketMania',
    authorUrl: `${BASE}/`,
    category: guessCategory(text),
    status: '',
  };
}

export async function fetchTicketManiaEvents() {
  const links = await fetchEventLinks();
  const rows = [];

  for (const url of links) {
    const row = await fetchEventDetail(url);
    if (row) rows.push(row);
    await sleep(250); // be polite, this is someone else's server
  }

  return rows;
}
