const packages = require('./packages');

// Short, static TKJ (Teknik Komputer dan Jaringan) domain intro used to seed
// the LLM with general UKK fundamentals. Kept inline so there is no file
// dependency (the old references/*.md MikroTik files are gone).
const TKJ_INTRO = `UKK TKJ 2026 adalah uji kompetensi keahlian Teknik Komputer dan Jaringan (SMK) yang menilai praktik nyata siswa pada domain:
- Jaringan (LAN/WAN, routing & switching, VLAN, addressing IPv4/IPv6, NAT, firewall/keamanan jaringan).
- Cloud / Private Cloud (virtualisasi, layanan jaringan, manajemen perangkat lunak & sarana cloud).
- Fiber Optik (instalasi, splicing, pengukuran link, OTDR, konektor, redaman).
- Layanan & Monitoring (DHCP, DNS, server, SNMP, monitoring kinerja & keamanan).
- K3 & Dokumentasi (keselamatan kerja, labelling, topologi, laporan praktik).

Prinsip umum penilaian praktik TKJ:
- Hasil (outcome) diukur dari kondisi akhir jaringan/layanan, bukan dari perintah tertentu.
- Langkah kerja mengikuti elemen kompetensi & standar operasional (SOP) paket yang diujikan.
- Keamanan & K3 (menggrounding, pelindung mata saat fusion splicing, labelling rapi) menjadi bagian penilaian.
- Verifikasi dilakukan dengan perintah READ-ONLY (show/display/get/print, ping, traceroute, ip, ss, systemctl status, cat file konfigurasi, dll).`;

// Build the "MATERI ACUAN / REFERENSI DOMAIN" reference block for an LLM prompt.
// `subset` may carry `packageId` (string) to inject the official competency
// brief for that package. Any other keys are ignored (legacy MikroTik flags
// removed). When no packageId is given, only the static intro is returned.
function buildMaterialsBlock(subset) {
  const parts = [];
  parts.push('### Pengantar TKJ (Dasar Umum UKK)\n' + TKJ_INTRO);

  const pkgId = subset && subset.packageId;
  if (pkgId) {
    const brief = packages.buildDomainBrief(pkgId);
    if (brief) parts.push('### Brief Paket Kompetensi (' + pkgId + ')\n' + brief);
  }

  if (!parts.length) return '';
  return 'MATERI ACUAN / REFERENSI DOMAIN:\n\n' + parts.join('\n\n');
}

// Shared instruction telling the model to reply with a single JSON object only.
function jsonOutputInstruction() {
  return 'Output HARUS berupa object JSON (tanpa markdown fence). Balas HANYA JSON, tanpa teks atau penjelasan di luar object JSON tersebut.';
}

// Repointed: the old MikroTik topic dropdown is gone. Return the official
// package list so the legacy route still resolves to something useful.
function scenarioTemplates() {
  return packages.listPackages();
}

module.exports = { buildMaterialsBlock, jsonOutputInstruction, scenarioTemplates };
