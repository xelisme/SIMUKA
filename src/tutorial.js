const crypto = require('crypto');
const packages = require('./packages');
const materials = require('./materials');
const llm = require('./llm');
const store = require('./store');

function buildTutorialPrompt({ packageId, elementIndex, level, mode }) {
  const el = packages.getElement(packageId, elementIndex);
  const mBlock = materials.buildMaterialsBlock({ packageId });
  const modeNote =
    mode === 'gui' ? 'HANYA langkah GUI / Web UI / controller (jelaskan lewat menu antarmuka)' :
    mode === 'cli' ? 'HANYA perintah CLI / OS (berikan perintah lengkap)' :
    'DUA versi untuk tiap langkah: GUI/Web UI DAN CLI/OS';

  const elContext = el ? `
ELEMEN KOMPETENSI YANG DIJADIKAN JOBSHEET:
- Unit: ${el.unitJudul || '-'}
- Elemen: ${el.elemen || '-'}
- Langkah Kerja Resmi (jadikan kerangka jobsheet):
${(el.langkahKerja && el.langkahKerja.length) ? el.langkahKerja.map((l, i) => `  ${i + 1}. ${l}`).join('\n') : '  (tidak ada langkah kerja terurai; susun langkah praktis yang masuk akal untuk elemen ini)'}
` : '(elemen tidak ditemukan — buat jobsheet umum untuk paket tersebut)';

  const pkg = packages.getPackage(packageId);
  const eq = pkg && pkg.peralatan && pkg.peralatan.length
    ? pkg.peralatan.map((x) => `  - ${x.nama}${x.spesifikasi ? ' — ' + x.spesifikasi : ''}`).join('\n')
    : '';
  const eqSection = eq ? `\nPERALATAN YANG TERSEDIA:\n${eq}\n` : '';

  return `Kamu adalah guru praktik UKK TKJ 2026 (Teknik Komputer dan Jaringan, SMK). Buatkan TUTORIAL/LATIHAN (bukan soal ujian) berbentuk jobsheet yang jelas agar siswa bisa mempraktikkan langsung elemen kompetensi di bawah.

${mBlock}
${elContext}${eqSection}

INSTRUKSI PENTING — ini JOBSHEET PRAKTIS, bukan teori:
- Level diminta: "${level}". Mode: ${modeNote}.
- Kembangkan elemen kompetensi & langkah kerja resmi di atas menjadi langkah yang LANGSUNG DIJALANKAN siswa di alat/perangkat/tools mereka (Packet Tracer, WinBox, WebUI controller, gear nyata, dll).
- SETIAP langkah wajib berisi AKSI KONKRET:
  * "cli": perintah LENGKAP yang bisa di-copy-paste & langsung dijalankan (mis. "ip addr add 192.168.1.1/24 dev eth0", "/interface vlan add name=vlan10 vlan-id=10 interface=ether2"). HANYA perintah — jangan beri penjelasan di sini.
  * "gui": path menu PRESIS langkah demi langkah (mis. "WebUI > Network > VLAN > Add > VLAN ID 10 > Apply"). HANYA langkah klik — jangan narasi.
  * "note": MAKSIMAL 1 kalimat — hanya peringatan K3/keselamatan/tips jebakan. Jangan jelaskan konsep.
- "pengantar": MAKSIMAL 2 kalimat (kenapa dipelajari). "tujuan": poin singkat, bukan narasi.
- Domain fiber optik / LAN fisik: sertakan langkah fisik NYATA (K3, penyambungan, ukur dengan power meter/OTDR, labelling) dengan aksi konkret. Cloud: langkah CLI/console. Jaringan: konfigurasi perangkat (CLI) dan/atau langkah GUI controller.

TINGKAT KESULITAN (wajib bedakan output per level):
  - pemula: langkah SANGAT rinci, asumsi belum punya pengetahuan awal. 2-3 bagian, total 4-8 langkah. cli/gui HARUS perintah LENGKAP & jelas. HINDARI istilah lanjut. Latihan 3 soal SANGAT dasar. Fokus langkah fisik/dasar.
  - menengah: tambahkan variasi & troubleshooting dasar. 3-5 bagian, total 8-14 langkah. Latihan 3-4 soal modifikasi.
  - lanjut: konsep mendalam + bagian "Monitoring & Troubleshooting". Asumsi MAHIR — kurangi penjelasan. 5-8 bagian, total 14-25 langkah. Latihan 4-5 soal desain/optimasi.

- Susun gaya jobsheet: pengantar singkat, tujuan, lalu bagian (A, B, C, ...) berisi langkah praktis.
- Tambahkan "latihan" (jumlah sesuai level) dan "catatan" (tips umum; untuk lanjut sertakan K3/performa).
- Ini tutorial, BUKAN soal — jangan sertakan kunci penilaian.

Output HARUS JSON object persis:
{
  "title": string,
  "level": string,
  "mode": "gui"|"cli"|"both",
  "pengantar": string,
  "tujuan": [string],
  "bagian": [ { "judul": string, "steps": [ { "urutan": number, "cli": string, "gui": string, "note": string } ] } ],
  "latihan": [string],
  "catatan": string
}

${materials.jsonOutputInstruction()}`;
}

async function generate(body, opts) {
  const packageId = body.packageId;
  const elementIndex = Number(body.elementIndex);
  if (!packageId || !packages.getPackage(packageId)) {
    throw new Error('packageId tidak valid. Pilih paket UKK TKJ 2026 yang tersedia (P1..P4).');
  }
  if (!Number.isInteger(elementIndex) || elementIndex < 0 || !packages.getElement(packageId, elementIndex)) {
    throw new Error('elementIndex tidak valid untuk paket tersebut.');
  }
  const level = body.level || 'pemula';
  const mode = ['gui', 'cli', 'both'].includes(body.mode) ? body.mode : 'both';

  const parsed = await llm.complete([
    { role: 'system', content: 'Kamu menyusun tutorial praktik UKK TKJ 2026 dalam bahasa Indonesia. Balas hanya JSON.' },
    { role: 'user', content: buildTutorialPrompt({ packageId, elementIndex, level, mode }) }
  ], { json: true, settings: opts && opts.settings });

  const id = 'tut_' + crypto.randomBytes(5).toString('hex');
  const full = {
    id,
    packageId,
    elementIndex,
    title: parsed.title || 'Tutorial Praktik',
    level: parsed.level || level,
    mode, // label reflects the mode the user explicitly requested
    pengantar: parsed.pengantar || '',
    tujuan: Array.isArray(parsed.tujuan) ? parsed.tujuan : [],
    bagian: Array.isArray(parsed.bagian) ? parsed.bagian : [],
    latihan: Array.isArray(parsed.latihan) ? parsed.latihan : [],
    catatan: parsed.catatan || ''
  };
  store.tutorials.put(full);
  return publicView(full);
}

function publicView(full) {
  return {
    id: full.id,
    packageId: full.packageId,
    elementIndex: full.elementIndex,
    title: full.title,
    level: full.level,
    mode: full.mode,
    pengantar: full.pengantar,
    tujuan: full.tujuan,
    bagian: full.bagian,
    latihan: full.latihan,
    catatan: full.catatan
  };
}

module.exports = { generate, publicView };
