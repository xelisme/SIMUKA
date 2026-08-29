'use strict';
// Loader for the official UKK TKJ 2025/2026 competency data.
// Source: data/ukk2026.json (built from "Daftar Unit per Paket UKK TKJ 2026.xlsx"
// + the four SPK PDFs). This is the single source of truth for packages,
// units, elements, work steps, equipment and example tasks.

const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '..', 'data', 'ukk2026.json');
const raw = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));

const packages = raw.packages || [];

function listPackages() {
  return packages.map((p) => ({
    id: p.id,
    title: p.title,
    jabatanKerja: p.jabatanKerja,
    skema: p.skema,
    alokasiWaktu: p.alokasiWaktu,
    kode: p.kode,
    unitCount: (p.units || []).length,
    elementCount: (p.elements || []).length,
  }));
}

function getPackage(id) {
  return packages.find((p) => p.id === id) || null;
}

function listUnits(id) {
  const p = getPackage(id);
  return p ? p.units || [] : [];
}

function listElements(id) {
  const p = getPackage(id);
  return p ? p.elements || [] : [];
}

function getElement(id, index) {
  const els = listElements(id);
  return els[index] || null;
}

function getEquipment(id) {
  const p = getPackage(id);
  return p ? p.peralatan || [] : [];
}

function getContohSoal(id) {
  const p = getPackage(id);
  return p ? p.contohSoal || '' : '';
}

// Flattened search across every element of every package.
// Returns matches with package context so callers can build jobsheets / soal.
function searchElements(query) {
  const q = (query || '').toLowerCase().trim();
  const out = [];
  for (const p of packages) {
    (p.elements || []).forEach((el, idx) => {
      const hay = `${el.unitJudul} ${el.elemen}`.toLowerCase();
      if (!q || hay.includes(q)) {
        out.push({
          packageId: p.id,
          packageTitle: p.title,
          index: idx,
          unitJudul: el.unitJudul,
          elemen: el.elemen,
          elemenUtama: el.elemenUtama,
          elemenPendukung: el.elemenPendukung,
          langkahKerja: el.langkahKerja || [],
        });
      }
    });
  }
  return out;
}

// Build a compact domain brief for an LLM prompt (package + units + elements).
function buildDomainBrief(id) {
  const p = getPackage(id);
  if (!p) return '';
  const lines = [];
  lines.push(`Paket: ${p.id} — ${p.title}`);
  lines.push(`Jabatan Kerja: ${p.jabatanKerja}`);
  lines.push(`Skema: ${p.skema}`);
  lines.push(`Alokasi Waktu: ${p.alokasiWaktu}`);
  lines.push(`Kode: ${p.kode}`);
  lines.push('Unit Kompetensi:');
  (p.units || []).forEach((u) => lines.push(`  - [${u.kode}] ${u.judul}`));
  lines.push('Elemen Kompetensi & Langkah Kerja:');
  (p.elements || []).forEach((el) => {
    lines.push(`  - ${el.elemen} (Unit: ${el.unitJudul})`);
    (el.langkahKerja || []).forEach((lk) => lines.push(`      * ${lk.replace(/\n+/g, ' ')}`));
  });
  const eq = (p.peralatan || []).map((x) => `      - ${x.nama}${x.spesifikasi ? ' — ' + x.spesifikasi : ''}`).join('\n');
  if (eq) lines.push('Peralatan:\n' + eq);
  return lines.join('\n');
}

module.exports = {
  meta: raw.meta,
  listPackages,
  getPackage,
  listUnits,
  listElements,
  getElement,
  getEquipment,
  getContohSoal,
  searchElements,
  buildDomainBrief,
};
