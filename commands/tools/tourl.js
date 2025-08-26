const toUrl = require('../../lib/toUrl.js');
const fs = require('fs');

const handler = async (m, { conn }) => {
    conn.sendMessage(m.chat, { react: { text: '♻️', key: m.key }});
    
    let q = m.quoted ? m.quoted : m;
    let mime = (q.msg || q).mimetype || '';

    if (!mime) {
        return m.reply('Tidak ada media yang ditemukan');
    }
    
    // Download media dari chat dan simpan sementara
    const mediaBuffer = await q.download();
    const tempPath = `./temp_${Date.now()}`;
    fs.writeFileSync(tempPath, mediaBuffer);
    
    try {
        // Unggah file menggunakan toUrl
        const url = await toUrl(tempPath, `upload-${Date.now()}`);
        
        // Buat detail pesan
        const detail = `*URL:* ${url}\n*Expired:* no exp (selama tersedia di server)`;
        
        // Kirim pesan dengan URL dan detail
        await conn.sendMessage(m.chat, {
            text: `*UPLOAD SUKSES*\n\n${detail}`,
            contextInfo: {
                externalAdReply: {
                    title: 'Open URL',
                    body: `Link UPLOAD: ${url}`,
                    sourceUrl: url,
                    thumbnailUrl: 'https://cdn.wbk.digital/files/upload-1756147274549',
                    mediaType: 1,
                    renderLargerThumbnail: true,
                }
            }
        }, { quoted: m });
        
    } catch (e) {
        return m.reply(`Gagal upload: ${e.message}`);
    } finally {
        // Hapus file sementara
        fs.unlinkSync(tempPath);
    }
};

handler.command = ['tourl', 'upload'];
handler.category = 'tools';
handler.description = 'Mengunggah media dan mendapatkan URL-nya.';
handler.limit = true;
handler.register = true;

module.exports = handler;