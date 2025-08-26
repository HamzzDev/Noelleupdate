const fs = require('fs').promises;
const path = require('path');
const syntaxError = require('syntax-error');

const handler = async (m, { text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(`Contoh:\n${usedPrefix + command} my_new_file.js`);
  }

  if (!m.quoted) {
    return m.reply('Harap reply/quote kode atau media yang ingin Anda simpan.');
  }

  // Menentukan path direktori dasar untuk folder 'lib'
  // __dirname berada di 'commands/owner', jadi perlu naik dua level
  const baseDir = path.join(__dirname, '../..', 'lib');
  
  // Menggabungkan path dasar dengan nama file dari user
  const filePath = path.join(baseDir, text);
  const filename = path.basename(filePath);

  // Untuk keamanan, pastikan path file tidak keluar dari direktori 'lib'
  if (!filePath.startsWith(baseDir)) {
    return m.reply('Path file tidak valid.');
  }

  // Pastikan direktori tujuan ada, jika tidak maka buatkan
  const dir = path.dirname(filePath);
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (e) {
    console.error(e);
    return m.reply('Gagal membuat direktori untuk file.');
  }

  try {
    if (m.quoted.text) {
      // Jika yang di-reply adalah teks (kode), cek sintaksnya dulu
      if (text.endsWith('.js')) {
          const error = syntaxError(m.quoted.text, filename, {
            sourceType: 'commonjs',
            allowReturnOutsideFunction: true,
            allowAwaitOutsideFunction: true,
          });
          if (error) {
            return m.reply(`Terdeteksi error sintaks pada kode yang Anda berikan:\n\n${error}`);
          }
      }
      
      await fs.writeFile(filePath, m.quoted.text);
      m.reply(`✅ Sintaks valid! Berhasil menyimpan file ke *lib/${text}*`);

    } else if (m.quoted.mediaMessage) {
      // Jika yang di-reply adalah media, langsung simpan
      const media = await m.quoted.download();
      await fs.writeFile(filePath, media);
      m.reply(`✅ Berhasil menyimpan media ke *lib/${text}*`);

    } else {
      m.reply('Tipe pesan yang Anda reply tidak didukung.');
    }
  } catch (e) {
    console.error('Error saat menyimpan file:', e);
    m.reply(`Terjadi error saat menyimpan file: ${e.message}`);
  }
};

handler.command = ['savelib', 'sflib'];
handler.category = 'owner';
handler.description = 'Menyimpan file (kode atau media) ke direktori lib/.';
handler.owner = true;

module.exports = handler;