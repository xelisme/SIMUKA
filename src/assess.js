const packages = require('./packages');
const materials = require('./materials');
const llm = require('./llm');
const store = require('./store');

// Generic TKJ assessment areas (replaces MikroTik-specific areas).
const TKJ_AREAS = ['Topologi', 'Pengalamatan', 'Keamanan', 'Layanan', 'Dokumentasi', 'K3'];

function buildAnalyzePrompt({ packageId, elementIndex, scenarioId, mode, output, tutorialContext }) {
  const mBlock = materials.buildMaterialsBlock(packageId ? { packageId } : {});

  let req, batasan, criteria;
  const el = packageId ? packages.getElement(packageId, elementIndex) : null;
  const scenario = scenarioId ? store.scenarios.get(scenarioId) : null;
  if (el) {
    const pkg = packages.getPackage(packageId);
    const eq = pkg && pkg.peralatan && pkg.peralatan.length
      ? pkg.peralatan.map((x) => `- ${x.nama}${x.spesifikasi ? ' — ' + x.spesifikasi : ''}`).join('\n')
      : '(tidak ada data peralatan)';
    req = `Elemen kompetensi: ${el.elemen || '-'} (Unit: ${el.unitJudul || '-'})`;
    batasan = `Peralatan: ${eq}`;
    const lk = (el.langkahKerja && el.langkahKerja.length)
      ? el.langkahKerja.map((l, i) => `${i + 1}. ${l}`).join('\n')
      : '(tidak ada langkah kerja terurai; nilai berdasarkan best practice TKJ)';
    criteria = `Langkah kerja yang harus tercermin pada output:\n${lk}\n\nPeralatan yang digunakan: ${eq}`;
  } else if (scenario) {
    req = `Skenario praktik: ${scenario.title || '-'}`;
    batasan = scenario.batasan || '-';
    const lk = (scenario.langkahKerja && scenario.langkahKerja.length)
      ? scenario.langkahKerja.map((l, i) => `${i + 1}. ${l}`).join('\n')
      : '(tidak ada langkah kerja terurai)';
    const hc = (scenario.hiddenCriteria && scenario.hiddenCriteria.length)
      ? scenario.hiddenCriteria.map((c, i) => `${i + 1}. ${c.point} — cek: ${c.check}`).join('\n')
      : '(tidak ada kriteria tersembunyi)';
    criteria = `Requirement: ${scenario.requirement || '-'}\n\nLangkah kerja siswa:\n${lk}\n\nKriteria sukses internal (hanya untuk juri):\n${hc}`;
  } else if (tutorialContext) {
    req = `Jobsheet praktik: ${tutorialContext.title || '(tanpa judul)'}`;
    const steps = Array.isArray(tutorialContext.bagian)
      ? tutorialContext.bagian
          .map((b) => {
            const ss = Array.isArray(b.steps) ? b.steps : [];
            return ss.map((s) => `- ${b.judul || ''}: ${s.gui || s.cli || ''}`).join('\n');
          })
          .filter(Boolean)
          .join('\n')
      : '';
    batasan = steps || '-';
    criteria = `Tidak ada kriteria resmi. Nilai berdasarkan apakah output mencerminkan langkah-langkah jobsheet di atas dan best practice TKJ.`;
  } else {
    req = '(tidak ada elemen/tutorial spesifik)';
    batasan = '-';
    criteria = '(tidak ada elemen spesifik; nilai berdasarkan output umum & best practice TKJ)';
  }

  const isGui = mode === 'gui';
  const modeLabel = isGui ? 'GUI (Web UI / Controller / Menu)' : 'CLI (Terminal / Perangkat / OS)';
  const guiNote = isGui
    ? `\nMATERI GUI: arahkan lewat NAVIGASI MENU / WEB UI / controller (contoh: "Masuk ke controller > Network > VLAN > tambah VLAN 10").\n`
    : '';

  const formatRule = isGui
    ? `FORMAT MODE GUI (WAJIB DIKUTI):
- level2: arahkan lewat NAVIGASI MENU / WEB UI / controller (contoh: "Controller > Network > klik + > VLAN ID: 10, Name: SISWA > Simpan"), BUKAN perintah CLI.
- level3: jelaskan langkah navigasi GUI lengkap untuk memperbaiki.
- fixCommands: tulis langkah menu GUI (bukan perintah CLI), pisahkan beberapa langkah dengan baris baru.`
    : `FORMAT MODE CLI (WAJIB DIKUTI):
- level2: arahkan lewat PERINTAH CLI / OS spesifik (contoh: "ip addr add 192.168.10.1/24 dev eth0" atau perintah device "interface vlan 10").
- level3: berikan perintah CLI perbaikan lengkap.
- fixCommands: tulis perintah CLI (bisa multi-baris, pisahkan dengan \\n).`;

  return `Kamu adalah juri praktik UKK TKJ 2026 (Teknik Komputer dan Jaringan, SMK). Kamu menilai hasil praktik siswa secara READ-ONLY dan membimbing dengan hint bertahap. Kamu TIDAK PERNAH mengubah konfigurasi perangkat/server.

MATERI ACUAN:
${mBlock}
${guiNote}

ELEMEN / KONTEKS YANG DINILAI:
Requirement: ${req}
Batasan: ${batasan}

KRITERIA SUKSES INTERNAL (yang harus kamu verifikasi lewat output):
${criteria}

OUTPUT SISWA (hasil perintah read-only / konfigurasi yang di-paste):
===== BEGIN OUTPUT =====
${output}
===== END OUTPUT =====

MODE PENILAIAN: ${modeLabel}
${formatRule}

TUGAS:
- Bandingkan output siswa dengan kriteria sukses & best practice TKJ. Temukan kesalahan / ketidaksesuaian.
- Untuk TIAP masalah buat object issue:
  area: salah satu dari [${TKJ_AREAS.join(', ')}] (pilih yang paling sesuai)
  severity: "low" | "medium" | "high"
  level1: arahkan area SAJA, bukan detail (1-2 kalimat, gaya "coba cek bagian X")
  level2: persempit ke langkah spesifik TANPA memberi nilai jawaban — ikuti FORMAT MODE di atas
  level3: jawaban penuh — apa yang salah, kenapa salah, dan cara memperbaiki — ikuti FORMAT MODE di atas
  fixCommands: string perbaikan SEBAGAI SARAN TEKS (tidak dijalankan) — ikuti FORMAT MODE di atas
  concept: penjelasan prinsip singkat di baliknya
- summary: ringkasan status hasil praktik (apa yang sudah benar, apa yang belum).
- Kalau tidak ada masalah: issues = [] dan summary menyatakan hasil sudah sesuai kriteria.
- Urutkan issues dari severity tinggi ke rendah.

Output HARUS JSON object persis:
{
  "summary": string,
  "issues": [ { "id": number, "area": string, "severity": string, "level1": string, "level2": string, "level3": string, "fixCommands": string, "concept": string } ]
}

${materials.jsonOutputInstruction()}`;
}

async function analyze({ packageId, elementIndex, scenarioId, mode, output, tutorialContext, settings }) {
  if (!output || !output.trim()) throw new Error('Output kosong. Paste hasil perintah/read-only atau jalankan audit SSH dulu.');
  const useMode = mode || (tutorialContext && tutorialContext.mode) || 'cli';

  const parsed = await llm.complete([
    { role: 'system', content: 'Kamu menilai praktik TKJ secara read-only dalam bahasa Indonesia. Balas hanya JSON.' },
    { role: 'user', content: buildAnalyzePrompt({ packageId, elementIndex, scenarioId, mode: useMode, output, tutorialContext }) }
  ], { json: true, settings });
  const issues = Array.isArray(parsed.issues) ? parsed.issues.map((it, i) => ({
    id: i + 1,
    area: TKJ_AREAS.includes(it.area) ? it.area : (it.area || 'Umum'),
    severity: ['low', 'medium', 'high'].includes(it.severity) ? it.severity : 'medium',
    level1: it.level1 || '',
    level2: it.level2 || '',
    level3: it.level3 || '',
    fixCommands: it.fixCommands || '',
    concept: it.concept || ''
  })) : [];
  return { summary: parsed.summary || 'Tidak ada ringkasan.', issues };
}

module.exports = { analyze };
