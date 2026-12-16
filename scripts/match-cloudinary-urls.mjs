#!/usr/bin/env node
// Matches local files in imagenes-eventos/ (named "<event id>.<ext>", from
// `npm run import:eventos`) against images already uploaded to Cloudinary,
// and rewrites borrador-eventos.csv's imageUrl column with each match's
// secure_url. Needs CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/
// CLOUDINARY_API_SECRET in .env.local (Cloudinary Console -> Dashboard).
// Run with: node --env-file=.env.local scripts/match-cloudinary-urls.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { basename, extname } from 'node:path';
import Papa from 'papaparse';
import { SHEET_COLUMNS } from './lib/shared.mjs';

const CSV_FILE = 'borrador-eventos.csv';
const IMAGES_DIR = 'imagenes-eventos';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  console.error(
    'Faltan CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET en .env.local.\n' +
      'Corre este script con: node --env-file=.env.local scripts/match-cloudinary-urls.mjs',
  );
  process.exit(1);
}

const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');

// The classic "List resources" endpoint — simpler and better documented than
// the Search API, and public_id/secure_url are always present in it.
async function fetchAllResources() {
  const resources = [];
  let nextCursor;

  do {
    const url = new URL(`https://api.cloudinary.com/v1_1/${cloudName}/resources/image`);
    url.searchParams.set('max_results', '500');
    if (nextCursor) url.searchParams.set('next_cursor', nextCursor);

    const res = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });
    if (!res.ok) throw new Error(`Cloudinary API -> HTTP ${res.status}`);
    const data = await res.json();
    resources.push(...data.resources);
    nextCursor = data.next_cursor;
  } while (nextCursor);

  return resources;
}

// Uploading "tal cual" through the Media Library normally sets public_id to
// the sanitized filename (no extension), but Cloudinary sometimes appends a
// random suffix for uniqueness — try an exact match first, then a prefix
// match, so a renamed-on-upload file is still found.
function findMatch(id, resources) {
  const exact = resources.find((r) => r.public_id === id || r.public_id.endsWith(`/${id}`));
  if (exact) return exact;
  return resources.find((r) => {
    const name = r.public_id.split('/').pop();
    return name.startsWith(id);
  });
}

async function run() {
  const localIds = readdirSync(IMAGES_DIR).map((file) => basename(file, extname(file)));
  console.log(`${localIds.length} imágenes locales en ${IMAGES_DIR}/.`);

  console.log('Consultando tu cuenta de Cloudinary...');
  const resources = await fetchAllResources();
  console.log(`${resources.length} imágenes encontradas en Cloudinary.`);

  const csv = readFileSync(CSV_FILE, 'utf8');
  const { data: rows } = Papa.parse(csv, { header: true });

  let matched = 0;
  const unmatched = [];

  for (const row of rows) {
    if (!row.id || !localIds.includes(row.id)) continue;
    const resource = findMatch(row.id, resources);
    if (resource) {
      row.imageUrl = resource.secure_url;
      matched++;
    } else {
      unmatched.push(row.id);
    }
  }

  const updatedCsv = Papa.unparse(rows, { columns: SHEET_COLUMNS });
  writeFileSync(CSV_FILE, `﻿${updatedCsv}`, 'utf8');

  console.log(`\n${matched} filas actualizadas con su URL de Cloudinary en ${CSV_FILE}.`);
  if (unmatched.length > 0) {
    console.log(`No se encontró match para: ${unmatched.join(', ')} — revísalas a mano.`);
  }
}

run();
