const fs = require('fs').promises;
const path = require('path');
const syntaxError = require('syntax-error');

const handler = async (m, { text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(`Contoh:\n${usedPrefix + command} owner/namapluginbaru.js`);
  }

  if (!m.quoted) {
    return m.reply('Harap reply/quote kode atau media yang ingin Anda simpan.');
  }

  const baseDir = path.join(__dirname, '../..', 'commands');
  const filePath = path.join(baseDir, text);
  const filename = path.basename(filePath);

  if (!filePath.startsWith(baseDir)) {
    return m.reply('Path file tidak valid.');
  }

  const dir = path.dirname(filePath);
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    console.error(e);
    return m.reply('Gagal membuat direktori untuk plugin.');
  }

  try {
    if (m.quoted.text) {
      const error = syntaxError(m.quoted.text, filename, {
        sourceType: 'commonjs',
        allowReturnOutsideFunction: true,
        allowAwaitOutsideFunction: true,
      });
      
      if (error) {
        return m.reply(`Terdeteksi error sintaks pada kode yang Anda berikan:\n\n${error}`);
      }
      
      await fs.writeFile(filePath, m.quoted.text);
      m.reply(`✅ Sintaks valid! Berhasil menyimpan plugin ke *${text}*`);

    } else if (m.quoted.mediaMessage) {
      const media = await m.quoted.download();
      await fs.writeFile(filePath, media);
      m.reply(`✅ Berhasil menyimpan media ke *${text}*`);

    } else {
      m.reply('Tipe pesan yang Anda reply tidak didukung.');
    }
  } catch (e) {
    console.error('Error saat menyimpan file:', e);
    m.reply(`Terjadi error saat menyimpan file: ${e.message}`);
  }
};

handler.command = ['savefile', 'sf'];
handler.category = 'owner';
handler.description = 'Menyimpan plugin atau file lain dari pesan yang di-reply, dengan pengecekan sintaks.';
handler.owner = true;

module.exports = handler;
