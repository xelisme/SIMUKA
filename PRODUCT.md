# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: **Siswa (student)** — peserta UKK TKJ 2026 (jurusan Teknik Komputer dan Jaringan, SMK) yang berlatih praktik jaringan untuk paket P1–P4. Mereka membuat soal praktik (skenario bergaya SPK), membaca jobsheet tutorial, mengerjakan di perangkat nyata/virtual, lalu dinilai.
Secondary: **Guru (teacher/instructor)** — membuat/review soal, memeriksa hasil penilaian, dan menilai. Produk dibangun student-first; tool guru ada tapi sekunder.

## Product Purpose

Web app untuk membantu siswa berlatih dan dinilai untuk Uji Kompetensi Keahlian (UKK) 2026 TKJ dengan cara mengerjakan. Ia menyusun soal praktik bergaya SPK (konteks bisnis, requirement, batasan, langkah kerja, kriteria sukses tersembunyi) dan tutorial jobsheet dari elemen kompetensi paket resmi, lalu — fitur utamanya — menilai hasil praktik siswa melalui **SSH baca-saja** (atau output yang di-paste) dengan petunjuk bertingkat (L1→L2→L3) yang mengajar而非 memberi jawaban. Asisten AI chat menjelaskan konsep dan konteks saat ini (skenario/tutorial) dalam Bahasa Indonesia.

## Positioning

**Read-only AI juri.** Mekanisme inti yang sulit ditiru: AI bertindak sebagai juri yang menilai hasil praktik perangkat jaringan nyata yang diambil secara aman via SSH baca-saja — tidak pernah mengubah perangkat, tidak menjalankan perintah destruktif, dan menampilkan setiap perintah sebelum menjalankannya. Siswa mendapat penilaian autentik dan bebas risiko.

SIMUKA **bukan simulator** — tidak menggantikan Packet Tracer, WinBox, atau perangkat nyata. Ia memberi latihan (skenario SPK) dan panduan (jobsheet), lalu menilai hasil praktik yang siswa kerjakan di tools mereka sendiri.

## Operating Context

- Siswa mengerjakan di perangkat jaringan nyata/virtual (switch, router, server, instalasi fiber optik) di lab atau mandiri, sesuai paket P1–P4.
- Sumber latihan: soal yang di-generate AI dari elemen kompetensi resmi (`data/ukk2026.json`), tutorial jobsheet dari elemen yang sama, atau output perangkat yang di-paste.
- Mode penilaian: audit SSH baca-saja langsung, atau paste output perangkat.
- AI kompatibel OpenAI (saat ini model lokal/Proxy); diatur via halaman Settings.
- Bahasa kelas: Bahasa Indonesia.

## Capabilities and Constraints

Capabilities:
- Generate soal praktik (skenario) dengan kriteria sukses tersembunyi di sisi server.
- Generate tutorial/jobsheet (langkah GUI + CLI) dari elemen kompetensi resmi per paket.
- Nilai hasil perangkat via SSH baca-saja atau output paste; petunjuk L1→L2→L3 bertingkat.
- Asisten AI chat kontekstual terikat view/skenario/tutorial saat ini.

Binding constraints (harus dijaga oleh pekerjaan mendatang):
- **SSH baca-saja**: penilaian tidak boleh mengubah perangkat — hanya perintah read-only; perintah destruktif ditolak.
- **Bahasa Indonesia**: UI dan copy tetap dalam Bahasa Indonesia.

Current implementation (tidak di-flag binding): LLM lokal/proxy; tanpa build step (HTML/CSS/JS polos + server Node/Express).

## Brand Commitments

- Name: **SIMUKA — Simulasi UKK TKJ 2026**.
- Voice: ramah, edukatif Bahasa Indonesia; AI adalah tutor sabar sekaligus juri adil.
- Tanpa aset merek eksternal, logo, atau materi hukum/bukti yang dikonfirmasi.

## Evidence on Hand

- Data resmi (kebenaran domain): `data/ukk2026.json` (paket, unit, elemen, langkah kerja, peralatan, contoh soal) + `src/packages.js`.
- Referensi domain: `references/tkj-domain.md`.
- Source aplikasi itu sendiri (server.js, src/*, public/*).
- Tanpa testimoni, studi kasus, atau data pelanggan. Jangan fabrikasi.

## Product Principles

1. **Safety first, always.** Penilaian baca-saja; AI tidak pernah mengubah perangkat siswa.
2. **Learn by doing.** Praktik perangkat nyata, umpan balik nyata — bukan simulasi.
3. **Guide, don't give.** Petunjuk bertingkat (L1→L2→L3) mengajari siswa menemukan jawaban.
4. **Indonesian-first.** Akses default untuk siswa dan guru lokal.

## Accessibility & Inclusion

Web app; harus usable oleh siswa dengan akses web dasar. Belum ada kebutuhan disabilitas spesifik di luar usability web standar. Pekerjaan mendatang sebaiknya memenuhi WCAG AA bila memungkinkan.
