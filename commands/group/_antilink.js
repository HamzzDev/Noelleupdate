const isLinkHttp = /chat.whatsapp.com/i;

const handler = m => m;

handler.all = async function (m, { conn, db, isAdmin }) {
    if (!m.isGroup || m.key.fromMe) return;

    const group = db.list().group[m.chat] || {};
    if (!group.antiLink) return;

    if (isLinkHttp.test(m.text)) {
        if (isAdmin) return;

        try {
            const groupInviteCode = await conn.groupInviteCode(m.chat);
            const currentGroupLink = `https://chat.whatsapp.com/${groupInviteCode}`;

            if (m.text.includes(currentGroupLink)) return;

            group.antiLinkWarn = group.antiLinkWarn || {};
            group.antiLinkWarn[m.sender] = (group.antiLinkWarn[m.sender] || 0) + 1;
            await db.save();

            const warningCount = group.antiLinkWarn[m.sender];
            const warningLimit = 3;

            if (warningCount >= warningLimit) {
                await m.reply(`*❗ Peringatan Terakhir!* Anda telah mengirim link grup lain sebanyak ${warningLimit} kali. Anda akan dikeluarkan.`);
                
                // Ambil metadata grup terbaru sebelum mencoba kick
                const groupMetadata = await conn.groupMetadata(m.chat);
                const isBotAdmin = groupMetadata.participants.find(p => p.id === conn.user.id)?.admin != null;

                if (isBotAdmin) {
                    await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove');
                    delete group.antiLinkWarn[m.sender];
                    await db.save();
                } else {
                    await m.reply('Bot tidak memiliki hak admin untuk mengeluarkan pelanggar.');
                }
            } else {
                await m.reply(`*❗ Dilarang Mengirim Link Grup Lain!*\n\nIni adalah peringatan ke-${warningCount} dari ${warningLimit}. Peringatan selanjutnya akan menyebabkan Anda dikeluarkan.`);
            }
            
            // Periksa kembali status bot admin sebelum menghapus
            const groupMetadataCheck = await conn.groupMetadata(m.chat);
            const isBotAdminCheck = groupMetadataCheck.participants.find(p => p.id === conn.user.id)?.admin != null;
            
            if (isBotAdminCheck) {
                await new Promise(resolve => setTimeout(resolve, 1000));
                await conn.sendMessage(m.chat, { delete: m.key });
            }
        } catch (e) {
            console.error(`[AntiLink] Error saat memproses link:`, e);
            m.reply('Terjadi kesalahan saat memproses anti-link.');
        }
    }
};

module.exports = handler;