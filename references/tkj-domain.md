# UKK TKJ 2026 — Domain Fundamentals (Ringkas)

Referensi umum untuk asisten & juri praktik TKJ (Teknik Komputer dan Jaringan, SMK).
Ini bukan sumber otoritatif; data resmi ada di `data/ukk2026.json` (via `src/packages.js`).

## Domain Utama
- **Jaringan (LAN/WAN)**: addressing IPv4/IPv6, subnetting, VLAN (802.1Q), trunking,
  routing statis & dinamis (OSPF/BGP), NAT, firewall/ACL, DHCP, DNS.
- **Private Cloud**: virtualisasi (KVM/QEMU, Proxmox, OpenStack), layanan jaringan cloud,
  manajemen storage & image, orkestrasi (Docker/Kubernetes dasar).
- **Fiber Optik**: jenis kabel (single/multi-mode), konektor (LC/SC/FC), fusion splicing,
  pelindung mata, pengukuran redaman (power meter / OTDR), penyambungan & labelling.
- **Layanan & Monitoring**: server (Linux), SNMP, logging, availability, keamanan akses.
- **K3 & Dokumentasi**: grounding, alat pelindung, kerapian labelling, topologi, laporan.

## Perintah Verifikasi Read-Only (contoh)
- Perangkat (Cisco): `show running-config`, `show ip interface brief`, `show vlan brief`,
  `show ip route`, `show ospf neighbor`, `show interfaces`, `show access-lists`.
- Perangkat (Huawei): `display current-configuration`, `display vlan`, `display ip routing-table`.
- Server/Linux: `cat <file>`, `systemctl status <svc>`, `ip a`, `ss -tulpn`, `journalctl -u <svc>`,
  `ping`, `traceroute`, `ethtool <if>`, `iptables -L -n -v`.
- Cloud: `openstack server list`, `kubectl get pods`, `docker ps`, `virsh list`.

## Prinsip Penilaian
- Nilai dari **outcome** (kondisi akhir), bukan perintah tertentu.
- Verifikasi selalu dengan perintah **read-only** — juri tidak mengubah konfigurasi.
- K3 & dokumentasi diperhitungkan sebagai bagian kompetensi.
