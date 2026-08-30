
https://github.com/user-attachments/assets/091cd0ff-28c8-4bea-ae82-5e74acb6bd44


# SIMUKA — Simulasi UKK TKJ 2026

<p align="center">
  <a href="https://github.com/xelisme/SIMUKA">GitHub</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Stack-Node%20%2B%20Express-339933?style=for-the-badge" alt="Stack"/>
  <img src="https://img.shields.io/badge/AI-OpenAI%20compatible-FF8C00?style=for-the-badge" alt="AI"/>
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License"/>
</p>

Platform latihan dan penilaian untuk Uji Kompetensi Keahlian (UKK) 2026 jurusan Teknik Komputer dan Jaringan (TKJ) SMK. Mengambil dari paket soal resmi (P1–P4) dan bertindak sebagai juri baca-saja yang menilai praktik siswa secara aman.

> **SIMUKA bukan hanya simulator.** Ini pendamping latihan & penilaian UKK TKJ 2026 — latihan dan jobsheet dikerjakan di tools masing-masing (Packet Tracer, WinBox, gear nyata, dll), lalu dinilai di sini.

Gunakan endpoint apa pun yang kompatibel dengan OpenAI. Atur di panel Settings atau via environment variable. Tanpa ubah kode, tanpa lock-in.

<table>
<tr><td><b>Buat Soal</b></td><td>AI menyusun skenario praktik bergaya SPK (konteks bisnis, requirement, batasan, langkah kerja, kriteria sukses tersembunyi) dari elemen kompetensi paket terpilih.</td></tr>
<tr><td><b>Nilai</b></td><td>Menilai hasil praktik via SSH baca-saja atau output yang di-paste terhadap langkah kerja elemen / peralatan, atau kriteria tersembunyi skenario. Petunjuk L1–L3 mengajar, bukan sekadar memberi jawaban.</td></tr>
<tr><td><b>Tutorial / Latihan</b></td><td>AI menyusun jobsheet dengan langkah GUI dan CLI dari elemen kompetensi paket.</td></tr>
<tr><td><b>Asisten AI</b></td><td>Chat kontekstual berbahasa Indonesia yang menjelaskan konsep sambil bekerja (termasuk hasil audit SSH langsung).</td></tr>
<tr><td><b>Read-only by design</b></td><td>Audit SSH hanya menjalankan perintah aman. Input destruktif ditolak sebelum dieksekusi.</td></tr>
</table>

Paket yang didukung (sumber: `data/ukk2026.json`):

| ID | Paket | Unit |
|----|-------|------|
| P1 | Junior Cyber Security | 9 |
| P2 | Junior Cloud Engineer | 4 |
| P3 | Fiber Optik | 8 |
| P4 | Junior Technical Support / LAN | 5 |

---

## Quick Start (lokal)

```bash
npm install
npm start
# buka http://localhost:4000
```

Buka menu **Settings** untuk isi Base URL, API Key, dan Model.

### Konfigurasi AI

Dua cara (GUI menimpa env):

1. **Environment variables** (persisten):
   ```bash
   LLM_BASE_URL=https://api.openai.com/v1
   LLM_API_KEY=sk-...
   LLM_MODEL=gpt-4o-mini
   ```
   Template: [.env-example](.env-example).
2. **GUI Settings** (per-session): key disimpan di cookie httpOnly bertanda tangan, kedaluwarsa otomatis 30 menit. Cocok untuk deploy stateless. Setel `COOKIE_SECRET` di env agar cookie tidak mudah dipalsukan.

---

## Struktur Proyek

| File | Isi |
|------|-----|
| `server.js` | Express app, route wiring, cookie settings |
| `data/ukk2026.json` | Data resmi UKK TKJ 2026 (paket, unit, elemen, langkah kerja, peralatan, contoh soal) |
| `src/packages.js` | Loader data tunggal (listPackages, getPackage, listElements, getEquipment, searchElements, buildDomainBrief, dll.) |
| `src/` | llm, scenarios, assess, tutorial, chat, ssh, store, materials |
| `references/` | referensi domain TKJ (`tkj-domain.md`) |
| `public/` | index.html, app.js, style.css (UI) |
| `render.yaml` | Render deploy config |

---

## Keamanan

- SSH baca-saja: hanya perintah aman, destruktif ditolak.
- Kunci GUI tidak persisten: di deploy stateless (fs read-only) kunci hanya ada di cookie session, hangus 30 menit.
- UI dan copy tetap Bahasa Indonesia.

---

## Sumber Soal
**Soal UKK:** https://smk.kemendikdasmen.go.id/ukk

## Repositori

<https://github.com/xelisme/SIMUKA>

## Lisensi

MIT - lihat [LICENSE](LICENSE).

Built by xelisme.

> Disclaimer: project ini di buat oleh AI dengan ide dari manusia.

Baca juga: [https://github.com/xelisme/mikrotik-praktik](https://github.com/xelisme/MikroTik-Praktik)
