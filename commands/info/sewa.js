const handler = async (m, { conn }) => {
  const sewaInfo = {
    imageUrl: "https://cdn.wbk.digital/files/upload-1756051466137",
    audioUrl: "https://cdn.wbk.digital/files/upload-1756051828456",
    priceList: `
〔 *SEWA BOT NOELLE-MD* 〕
⬣
│
├ 📆 *Durasi & Harga:*
│    • 1 Minggu ─ 💵 Rp 5.000
│    • 1 Bulan  ─ 💵 Rp 15.000
│    • 2 Bulan  ─ 💵 Rp 25.000
│    • 2 Bulan + Premium : Rp 30.000
│
├ 👑 *Keuntungan Premium:*
│    • Akses fitur eksklusif
│    • Prioritas bantuan 24/7
│    • Tanpa delay & anti-limit
│
├ 📱 *Kontak Owner:*
│    wa.me/6289508242211
│
├ 📝 *Catatan Penting:*
│    • Premium mengikuti masa sewa
│    • Konfirmasi via chat owner
│    • Garansi bot aktif 24 jam
│
╰─────────────────⬣`,
    buttons: [
      {
        buttonId: '.allmenu',
        buttonText: {
          displayText: '📜 LIHAT FITUR'
        },
        type: 1
      }
    ]
  };

  try {
    // Kirim gambar + caption + button
    await conn.sendMessage(m.chat, {
      image: { url: sewaInfo.imageUrl },
      caption: sewaInfo.priceList.trim(),
      footer: '✨ Noelle-MD By HamzzDev',
      buttons: sewaInfo.buttons,
      headerType: 4
    }, { quoted: m });

    // Kirim audio dari link
    await conn.sendMessage(m.chat, {
      audio: { url: sewaInfo.audioUrl },
      mimetype: 'audio/mpeg',
      ptt: true
    }, { quoted: m });

    // React sukses
    await conn.sendMessage(m.chat, {
      react: { text: '✅', key: m.key }
    });

  } catch (error) {
    console.error('Error:', error);
    await conn.reply(m.chat, '⚠️ Gagal mengirim info sewa, silakan coba lagi.', m);
    await conn.sendMessage(m.chat, {
      react: { text: '❌', key: m.key }
    });
  }
};

handler.command = ['sewa', 'sewabot'];
handler.category = 'info';
handler.description = 'Menampilkan info sewa bot.';
handler.register = true;

module.exports = handler;