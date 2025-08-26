const fs = require('fs');
const archiver = require('archiver');
const path = require('path');

// Fungsi utama untuk melakukan proses backup
const performBackup = async (conn, m, db, isManual = false) => {
    console.log(`[${isManual ? 'Manual' : 'Auto'} Backup] Memulai proses backup...`);

    const dateStr = new Date().toISOString().split('T')[0];
    const backupZip = `backup-${dateStr}.zip`;
    const output = fs.createWriteStream(backupZip);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', async () => {
        const fileSize = (archive.pointer() / 1024 / 1024).toFixed(2); // Ukuran dalam MB
        const cap = `✅ *${isManual ? 'Backup Manual' : 'Auto-Backup'} Berhasil*\n\nTanggal: ${new Date().toLocaleString('id-ID')}\nUkuran: ${fileSize} MB`;
        console.log(`[Backup] Proses pengarsipan selesai. Mengirim file...`);

        try {
            const owners = db.list().owner || [];
            if (owners.length === 0 && !m) {
                // Jangan kirim jika tidak ada owner dan bukan manual command
                return console.warn('[Backup] Tidak ada owner terdaftar, backup tidak dikirim.');
            }
            
            // Kirim ke semua owner atau ke pengirim jika manual
            const recipient = m ? [m.sender] : owners;
            for (let id of recipient) {
                await conn.sendMessage(id, {
                    document: { url: path.resolve(backupZip) },
                    fileName: backupZip,
                    mimetype: 'application/zip',
                    caption: cap
                });
            }
            console.log('[Backup] File backup berhasil dikirim.');
        } catch (e) {
            console.error('[Backup] Gagal mengirim file backup:', e);
        } finally {
            fs.unlinkSync(backupZip);
        }
    });

    archive.on('error', (err) => {
        console.error('[Backup] Terjadi kesalahan:', err);
    });

    archive.pipe(output);
    archive.glob('**/*', {
        cwd: '.',
        ignore: ['node_modules/**', '*.zip', 'auth/**']
    });

    await archive.finalize();
};

const handler = async (m, { conn, command, text, db }) => {
    db.list().settings = db.list().settings || {};
    db.list().settings.backup = db.list().settings.backup || { enabled: false, lastBackup: 0 };
    
    // Perintah untuk mengaktifkan/menonaktifkan auto-backup
    if (command === 'autobackup') {
        if (!text) return m.reply('Gunakan format: .autobackup on/off');
        if (text.toLowerCase() === 'on') {
            db.list().settings.backup.enabled = true;
            await db.save();
            m.reply('✅ Auto-backup harian berhasil diaktifkan.');
        } else if (text.toLowerCase() === 'off') {
            db.list().settings.backup.enabled = false;
            await db.save();
            m.reply('❌ Auto-backup harian berhasil dimatikan.');
        } else {
            m.reply('Pilihan hanya "on" atau "off".');
        }
        return;
    }

    // Perintah untuk backup manual
    if (command === 'backupnow') {
        m.reply('⏳ Memulai backup manual, mohon tunggu sebentar...');
        await performBackup(conn, m, db, true);
        db.list().settings.backup.lastBackup = Date.now();
        await db.save();
        return;
    }
};

handler.all = async function (m, { conn, db }) {
    const settings = db.list().settings?.backup;
    if (!settings || !settings.enabled) return;

    const backupInterval = 24 * 60 * 60 * 1000;
    if (Date.now() - (settings.lastBackup || 0) < backupInterval) return;
    
    await performBackup(conn, null, db, false);
    settings.lastBackup = Date.now();
    await db.save();
};

handler.command = ['autobackup', 'backupnow'];
handler.category = 'owner';
handler.description = 'Mengelola fitur backup otomatis atau backup manual.';
handler.owner = true;

module.exports = handler;