const handler = async (m, { conn, command, text, db }) => {
    if (!m.isGroup) return m.reply('Fitur ini hanya untuk grup!');
    
    let group = db.list().group[m.chat] || {};
    
    if (!text) {
        const status = group.antiLink ? 'Aktif' : 'Mati';
        return m.reply(`Status anti-link saat ini: *${status}*.\nGunakan format: .${command} on/off`);
    }

    if (text.toLowerCase() === 'on') {
        group.antiLink = true;
        await db.save();
        m.reply('✅ Fitur Anti-Link dengan sistem peringatan berhasil diaktifkan.');
    } else if (text.toLowerCase() === 'off') {
        group.antiLink = false;
        await db.save();
        m.reply('❌ Fitur Anti-Link berhasil dimatikan.');
    } else {
        m.reply('Pilihan hanya "on" atau "off".');
    }
};

handler.command = ['antilink'];
handler.category = 'group';
handler.description = 'Mengaktifkan anti-link dengan sistem peringatan & kick.';
handler.admin = true;
handler.group = true;

module.exports = handler;