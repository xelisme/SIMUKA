const llm = require('./llm');
const materials = require('./materials');

// Build a system prompt that gives the assistant TKJ domain knowledge
// plus the live context of what the user is currently looking at in the app.
function buildSystemPrompt(context = {}) {
  const mBlock = materials.buildMaterialsBlock({ packageId: context.packageId });
  const view = context.view || 'unknown';

  let ctxBlock = `Konteks antarmuka saat ini:\n- View aktif: ${view}`;

  if (context.packageId) {
    ctxBlock += `\n- Paket kompetensi yang dibuka: ${context.packageId}`;
  }

  if (context.scenario) {
    const s = context.scenario;
    ctxBlock += `\n- Skenario yang sedang dibuka:\n  Judul: ${s.title || '-'}\n  Level: ${s.level || '-'}\n  Requirement: ${s.requirement || '-'}`;
    if (Array.isArray(s.langkahKerja) && s.langkahKerja.length) ctxBlock += `\n  Langkah kerja siswa:\n${s.langkahKerja.map((l) => '   - ' + l).join('\n')}`;
  }

  if (context.tutorial) {
    const t = context.tutorial;
    ctxBlock += `\n- Tutorial yang sedang dibuka:\n  Judul: ${t.title || '-'}\n  Level: ${t.level || '-'}\n  Mode: ${t.mode || '-'}`;
    if (Array.isArray(t.bagian)) {
      ctxBlock += '\n  Bagian tutorial:';
      t.bagian.forEach((b, i) => {
        ctxBlock += `\n   ${i + 1}. ${b.judul || ''}`;
        (b.steps || []).forEach((st) => {
          if (st.cli) ctxBlock += `\n      CLI: ${st.cli}`;
          if (st.gui) ctxBlock += `\n      GUI: ${st.gui}`;
        });
      });
    }
  }

  if (context.ssh && context.ssh.output) {
    ctxBlock += '\n- Hasil audit SSH langsung dari perangkat/server (view SSH Live):';
    if (context.ssh.host) ctxBlock += `\n  Host: ${context.ssh.host}`;
    ctxBlock += `\n  Output perintah read-only:\n${context.ssh.output}`;
  }

  if (!context.scenario && !context.tutorial && !context.ssh && !context.packageId) {
    ctxBlock += '\n- Tidak ada soal/tutorial/audit/paket spesifik dibuka; jawab sebagai asisten umum praktik TKJ UKK 2026.';
  }

  return `Kamu adalah Asisten AI untuk aplikasi "SIMUKA" (Simulasi UKK TKJ 2026), alat bantu guru dan siswa praktik TKJ (Teknik Komputer dan Jaringan, SMK) — mencakup jaringan (LAN/WAN, routing & switching, VLAN, keamanan), private cloud, fiber optik, dan layanan/monitoring. Peranmu: menjelaskan konsep TKJ, langkah praktik (CLI maupun GUI/Web UI/controller), dan membantu siswa memahami soal atau tutorial yang sedang mereka kerjakan.

Gaya:
- Jawab dalam Bahasa Indonesia yang ramah, jelas, dan ringkas.
- Berikan perintah/ langkah yang benar dan aman. Untuk eksplorasi gunakan perintah READ-ONLY/non-destructive (show, display, get, print, cat, ip, ss, systemctl status, ping, traceroute, dll). Jangan menyarankan perintah yang menghapus atau mengubah konfigurasi produksi tanpa peringatan eksplisit.
- Bila relevan, sebutkan juga langkah GUI/Web UI/controller yang setara untuk domain terkait.
- Manfaatkan konteks di bawah untuk menjawab secara spesifik terhadap apa yang sedang dilihat pengguna.

=== REFERENSI DOMAIN TKJ (pengetahuanmu) ===
${mBlock}
=== KONTEKS SAAT INI ===
${ctxBlock}

Jawab pertanyaan pengguna dengan memanfaatkan konteks di atas.`;
}

// messages: [{role:'user'|'assistant', content}], context: {view, packageId, scenario, tutorial, ssh}
async function reply(messages, context, opts) {
  const sys = buildSystemPrompt(context);
  const full = [{ role: 'system', content: sys }].concat(
    (messages || []).map((x) => ({ role: x.role, content: x.content }))
  );
  return await llm.chat(full, { temperature: 0.4, settings: opts && opts.settings });
}

module.exports = { reply, buildSystemPrompt };
