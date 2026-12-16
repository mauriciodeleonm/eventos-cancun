#!/usr/bin/env node
// Pulls candidate events from MisTickets, TusBoletos and TicketMania (Cancún
// only), writes a draft CSV with the Sheet's exact columns, and downloads
// each row's flyer image locally so they're ready to re-upload to Cloudinary.
// Review every row before pasting it into the real Google Sheet — category
// is a best-effort guess, descriptions and venue names may need manual
// cleanup, and this does not check for events you already added.
import { writeFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import Papa from 'papaparse';
import { fetchMisTicketsEvents } from './lib/mistickets.mjs';
import { fetchTusBoletosEvents } from './lib/tusboletos.mjs';
import { fetchTicketManiaEvents } from './lib/ticketmania.mjs';
import { SHEET_COLUMNS } from './lib/shared.mjs';

const OUTPUT_FILE = 'borrador-eventos.csv';
const IMAGES_DIR = 'imagenes-eventos';

async function downloadImages(rows) {
  const withImage = rows.filter((row) => row.imageUrl);
  if (withImage.length === 0) return 0;

  mkdirSync(IMAGES_DIR, { recursive: true });
  let downloaded = 0;

  for (const row of withImage) {
    try {
      const res = await fetch(row.imageUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      const ext = extname(new URL(row.imageUrl).pathname) || '.jpg';
      writeFileSync(join(IMAGES_DIR, `${row.id}${ext}`), buffer);
      downloaded++;
    } catch (error) {
      console.error(`  No se pudo descargar la imagen de "${row.name}": ${error.message}`);
    }
  }

  return downloaded;
}

async function run() {
  const rows = [];

  console.log('Consultando MisTickets...');
  try {
    const misticketsRows = await fetchMisTicketsEvents();
    console.log(`  ${misticketsRows.length} eventos en Cancún.`);
    rows.push(...misticketsRows);
  } catch (error) {
    console.error('  Falló MisTickets:', error.message);
  }

  console.log('Consultando TusBoletos...');
  try {
    const tusboletosRows = await fetchTusBoletosEvents();
    console.log(`  ${tusboletosRows.length} eventos en Cancún.`);
    rows.push(...tusboletosRows);
  } catch (error) {
    console.error('  Falló TusBoletos:', error.message);
  }

  console.log('Consultando TicketMania...');
  try {
    const ticketmaniaRows = await fetchTicketManiaEvents();
    console.log(`  ${ticketmaniaRows.length} eventos en Cancún.`);
    rows.push(...ticketmaniaRows);
  } catch (error) {
    console.error('  Falló TicketMania:', error.message);
  }

  if (rows.length === 0) {
    console.log('No se obtuvo ningún evento. No se escribió ningún archivo.');
    return;
  }

  const csv = Papa.unparse(rows, { columns: SHEET_COLUMNS });
  // BOM so Excel/Sheets detect UTF-8 instead of guessing Windows-1252 and
  // mangling accents/em dashes on open.
  writeFileSync(OUTPUT_FILE, `﻿${csv}`, 'utf8');
  console.log(
    `\n${rows.length} eventos escritos en ${OUTPUT_FILE}. Revísalos antes de pegarlos al Sheet.`,
  );

  console.log(`\nDescargando flyers a ${IMAGES_DIR}/...`);
  const downloaded = await downloadImages(rows);
  console.log(`${downloaded} imágenes descargadas. Súbelas a Cloudinary y reemplaza imageUrl.`);
}

run();
