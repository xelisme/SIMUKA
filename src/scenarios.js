const crypto = require('crypto');
const packages = require('./packages');
const materials = require('./materials');
const llm = require('./llm');
const store = require('./store');

// Catalog of read-only verification commands the AI may choose from for a TKJ
// audit. These mirror what a juri would run to verify a student's praktik
// WITHOUT mutating the device/server. Grouped by domain so the model can pick
// the relevant subset for the chosen package.
const AUDIT_CATALOG = `
[Kategori: Perangkat Jaringan - Cisco/Juniper (CLI)]
show running-config
show startup-config
show version
show ip interface brief
show ip route
show ip ospf neighbor
show ip bgp summary
show ip nat translations
show ip nat statistics
show vlan brief
show interfaces
show interfaces status
show interfaces trunk
show spanning-tree
show access-lists
show cdp neighbors detail
show lldp neighbors detail
show logging
show crypto ipsec sa
show ip ssh
show users

[Kategori: Perangkat Jaringan - Huawei (CLI)]
display current-configuration
display ip routing-table
display vlan
display interface brief
display ip interface brief
display ospf peer
display firewall session table
display lldp neighbor
display logbuffer
display device

[Kategori: Server / Linux]
cat /etc/network/interfaces
cat /etc/netplan/*.yaml
cat /etc/resolv.conf
cat /etc/hosts
cat /etc/dhcp/dhcpd.conf
cat /etc/nginx/sites-enabled/*
systemctl status <layanan>
systemctl is-active <layanan>
journalctl -u <layanan> -n 50
ip a
ip route
ip neigh
ss -tulpn
netstat -tulpn
iptables -L -n -v
nft list ruleset
ethtool <interface>
ping <host>
traceroute <host>
uname -a
free -h
df -h
hostname
ls -l /etc/<layanan>

[Kategori: Cloud / Virtualisasi]
openstack server list
openstack network list
kubectl get pods -A
kubectl get svc -A
kubectl describe <resource>
docker ps
docker images
virsh list --all
virsh dominfo <domain>

[Kategori: Fiber Optik / LAN Fisik]
show interface transceiver detail
show optical-module information
display transceiver interface
ethtool -m <interface>
show lldp neighbors
cable-diagnostics / show cable-status
`;

// Per-level difficulty guidance. The frontend sends "pemula" | "menengah" | "lanjut".
// Scenarios previously ignored level (always UKK-advanced); this makes "pemula"
// genuinely beginner-friendly for SMK students per tester feedback.
const LEVEL_GUIDE = {
  pemula: `Soal untuk siswa SMK PEMULA — buat SEPAGI mungkin namun tetap relevan dengan elemen kompetensi:
- konteksBisnis: singkat & familiar (warnet, sekolah, kantor kecil, rumah). Bahasa sederhana.
- requirement: TULIS 1–3 outcome KONKRET & SEDERHANA (mis. "komputer klien bisa akses internet", "VLAN 10 terbentuk dan bisa ping"), BUKAN langkah perintah.
- HINDARI topik lanjut: QoS, BGP, OSPF (kecuali sangat dasar), IPsec/VPN rumit, subnetting VLSM, NAT port-forward kompleks, routing dinamis. Gunakan dasar (VLAN, IP address, kabel/patcing, DHCP, DNS sederhana, konfigurasi interface).
- batasan: longgar & beri arahan (boleh pakai GUI/Web UI/controller, boleh CLI sederhana).
- langkahKerja: 4–8 langkah jelas, berurutan, beri contoh perintah sederhana bila perlu.
- hiddenCriteria: 3–5 poin SEDERHANA & mudah diverifikasi dengan perintah read-only dasar (mis. show ip interface brief, ping, show vlan brief).
- Jelaskan istilah teknis singkat.`,
  menengah: `Soal untuk siswa SMK MENENGAH — standar UKK: requirement 3–5 outcome, tambahkan variasi & sedikit troubleshooting, topik menengah wajar (VLAN + trunk, routing statis, DHCP server, NAT dasar).`,
  lanjut: `Soal untuk siswa SMK MAHIR/tingkat lanjut — standar UKK tinggi: requirement kompleks, boleh pakai topik lanjut (routing dinamis, QoS, VPN/IPsec, subnetting, desain jaringan). Asumsi siswa mahir.`
};

function buildGeneratePrompt({ packageId, level, notes }) {
  const pkg = packages.getPackage(packageId);
  const brief = pkg ? packages.buildDomainBrief(packageId) : '';
  const mBlock = materials.buildMaterialsBlock({ packageId });
  return `Kamu adalah guru sekaligus juri praktik UKK TKJ 2026 (Teknik Komputer dan Jaringan, SMK). Tugasmu membuat soal praktik berbentuk studi kasus perusahaan yang realistis, lalu nanti menilai hasil praktik siswa secara READ-ONLY.

${mBlock}

${brief ? '=== DATA RESMI PAKET KOMPETENSI YANG DIUJIKAN ===\n' + brief + '\n=== AKHIR DATA PAKET ===\n' : ''}

INSTRUKSI PEMBUATAN SOAL:
- Level diminta: "${level}".${notes ? ' Catatan dari guru/siswa: "' + notes + '".' : ''}
- Buat soal praktik bergaya SPK (Standar Pembuatan Kriteria) / studi kasus: berikan konteksBisnis (cerita singkat kenapa dunia usaha/industri butuh hal ini), requirement (HASIL AKHIR yang harus dicapai siswa, ditulis sebagai OUTCOME/kondisi, BUKAN langkah perintah), dan batasan (mis. hanya CLI, hanya GUI/controller, tidak boleh downtime, waktu tertentu, peralatan tertentu).
- Soal HARUS relevan dengan elemen kompetensi & langkah kerja paket di atas. Gunakan peralatan (peralatan) yang tercantum sebagai konteks alat.
- JANGAN masukkan kriteria penilaian ke bagian yang dilihat siswa. Simpan di hiddenCriteria (array poin terukur yang bisa diverifikasi lewat perintah read-only).
- Tentukan langkahKerja: daftar langkah praktik (checklist) yang dikerjakan siswa, diadaptasi dari langkahKerja paket — ini TETAP ditampilkan ke siswa sebagai panduan/checklist, BUKAN kunci jawaban.
- Tentukan auditCommands: pilih perintah READ-ONLY dari katalog di bawah yang relevan untuk memverifikasi hasil (hanya show/display/get/print/cat/status/ping/traceroute/ss/ip/dll — TIDAK BOLEH mengubah konfigurasi). Pilih secukupnya sesuai domain paket.

===== KATALOG COMMAND READ-ONLY (TKJ) =====
${AUDIT_CATALOG}

Output HARUS JSON object persis dengan field:
{
  "title": string,
  "level": string,
  "konteksBisnis": string,
  "requirement": string,
  "batasan": string,
  "langkahKerja": [ string ],
  "hiddenCriteria": [ { "point": string, "check": string } ],
  "auditCommands": [ string ]
}

${LEVEL_GUIDE[level] ? '\nPANDUAN KHUSUS LEVEL "' + level + '":\n' + LEVEL_GUIDE[level] + '\n' : ''}
${materials.jsonOutputInstruction()}`;
}

async function generate(body, opts) {
  const packageId = body.packageId;
  if (!packageId || !packages.getPackage(packageId)) {
    throw new Error('packageId tidak valid. Pilih paket UKK TKJ 2026 yang tersedia (P1..P4).');
  }
  const level = body.level || 'pemula';
  const parsed = await llm.complete([
    { role: 'system', content: 'Kamu membuat soal praktik UKK TKJ 2026 dalam bahasa Indonesia. Balas hanya JSON.' },
    { role: 'user', content: buildGeneratePrompt({ packageId, level, notes: body.notes }) }
  ], { json: true, settings: opts && opts.settings });

  const id = 'sc_' + crypto.randomBytes(5).toString('hex');
  const full = {
    id,
    packageId,
    title: parsed.title || 'Skenario Praktik',
    level: parsed.level || level,
    konteksBisnis: parsed.konteksBisnis || '',
    requirement: parsed.requirement || '',
    batasan: parsed.batasan || '',
    langkahKerja: Array.isArray(parsed.langkahKerja) ? parsed.langkahKerja : [],
    hiddenCriteria: Array.isArray(parsed.hiddenCriteria) ? parsed.hiddenCriteria : [],
    auditCommands: Array.isArray(parsed.auditCommands) ? parsed.auditCommands : []
  };
  store.scenarios.put(full);
  return publicView(full);
}

// Student/public view: omit hiddenCriteria & auditCommands, KEEP langkahKerja
// (it is the student checklist, not the answer key).
function publicView(full) {
  return {
    id: full.id,
    packageId: full.packageId,
    title: full.title,
    level: full.level,
    konteksBisnis: full.konteksBisnis,
    requirement: full.requirement,
    batasan: full.batasan,
    langkahKerja: full.langkahKerja
  };
}

module.exports = { generate, publicView };
