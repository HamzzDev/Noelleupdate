const handler = async (m, { conn, text }) => {
    // Ambil metadata grup langsung di dalam plugin
    const groupMetadata = await conn.groupMetadata(m.chat);
    const participants = groupMetadata.participants;

    // Teks pesan opsional dari admin
    const messageText = text ? `\n*Pesan dari Admin:*\n> ${text}\n` : '';

    // Header yang lebih rapi
    let header = `*––––『  TAG ALL 』––––*\n${messageText}\n`;
    
    // Body pesan dengan daftar anggota
    let body = participants.map((mem, index) => {
        return `┃ *@${mem.id.split('@')[0]}*`;
    }).join('\n');
    
    // Footer
    const footer = `\n┗–––––––––––––––––––––`;

    // Gabungkan semua bagian
    const fullMessage = header + body + footer;
    
    // Kirim pesan dengan mentions
    await conn.sendMessage(m.chat, {
        text: fullMessage,
        mentions: participants.map(a => a.id)
    }, {
        quoted: m
    });
};

handler.command = ['tagall', 'taga'];
handler.category = 'group';
handler.description = 'Tag semua member grup dengan tampilan rapi.';
handler.admin = true;
handler.group = true;

module.exports = handler;