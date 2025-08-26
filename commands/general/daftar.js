const _ = require('lodash');
const { createCanvas, registerFont } = require('canvas');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');

// --- KONFIGURASI EMAIL (WAJIB DIISI) ---
const transporter = nodemailer.createTransport({
  service: 'gmail', // Ganti dengan provider email Anda
  auth: {
    user: 'manusai754@gmail.com', // Ganti dengan alamat email Anda
    pass: 'eqytkhkquoswiggq '    // Ganti dengan APP PASSWORD dari email Anda
  }
});

// --- FUNGSI HELPER ---

async function generateVerificationImage(code) {
  try {
    const fontPath = path.join(__dirname, '../../src/font/Zahraaa.ttf');
    if (fs.existsSync(fontPath)) {
      registerFont(fontPath, { family: 'Zahraaa' });
    } else {
      console.warn(`Peringatan: File font tidak ditemukan di ${fontPath}. Menggunakan font sistem.`);
    }

    const canvas = createCanvas(300, 150);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = '50px Zahraaa, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    
    for (let i = 0; i < code.length; i++) {
        ctx.fillStyle = `rgb(${_.random(0, 150)}, ${_.random(0, 150)}, ${_.random(0, 150)})`;
        const x = centerX - (code.length - 1) * 20 / 2 + i * 20;
        const y = centerY + _.random(-10, 10);
        ctx.fillText(code[i], x, y);
    }
    
    return canvas.toBuffer();
  } catch (e) {
    console.error('Canvas Error:', e);
    return Buffer.from([]);
  }
}

async function sendVerificationEmail(to, code) {
  const mailOptions = {
    from: transporter.options.auth.user,
    to: to,
    subject: `Kode Verifikasi Pendaftaran untuk Bot Anda`,
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2>Verifikasi Pendaftaran Anda</h2>
        <p>Gunakan kode berikut untuk menyelesaikan pendaftaran:</p>
        <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; border-radius: 5px;">
          ${code}
        </div>
        <p>Kode ini berlaku selama 5 menit.</p>
      </div>
    `
  };
  await transporter.sendMail(mailOptions);
}

// --- HANDLER UTAMA ---

const handler = async (m, { conn, usedPrefix, command, text, db }) => {
  db.list().verif = db.list().verif || {};
  
  const user = db.list().user[m.sender] || {};
  const INPUT_REGEX = /^(.+?)\.(\d+)$/;

  if (user.registered) return m.reply(`✅ *Anda sudah terdaftar!*\nUntuk mendaftar ulang, ketik: *${usedPrefix}unreg*`);

  if (command === 'daftar' || command === 'reg' || command === 'register') {
    const exampleAge = _.random(18, 40);
    if (!text || !INPUT_REGEX.test(text)) {
      return m.reply(`📄 *Format salah!*\nContoh: *${usedPrefix}daftar NamaAnda.${exampleAge}*\n\n> .daftar HamzzDev.23`);
    }
    
    const [, name, ageInput] = text.match(INPUT_REGEX);
    const age = parseInt(ageInput);
    
    if (!name.match(/^[a-zA-Z0-9 ]{3,25}$/)) {
      return m.reply(`⚠️ *Nama tidak valid!*\nGunakan 3-25 karakter.`);
    }
    if (age < 15 || age > 65) {
      return m.reply(`⚠️ *Umur tidak valid!*\nHarus antara 15 hingga 65 tahun.`);
    }
    
    const verificationCode = _.random(100000, 999999).toString();
    db.list().verif[m.sender] = {
        name: name.trim(),
        age,
        code: verificationCode,
        timestamp: Date.now()
    };
    await db.save();
        
    const verifImage = await generateVerificationImage(verificationCode);
    const sentMsg = await conn.sendMessage(m.chat, {
        image: verifImage,
        caption: `Halo, *${name}*! Untuk menyelesaikan pendaftaran, **balas pesan ini** dengan kode yang ada pada gambar.\n\nKode akan hangus dalam 5 menit.`
    }, { quoted: m });

    global.sesiInteraktif = global.sesiInteraktif || {};

    global.sesiInteraktif[sentMsg.key.id] = async (replyMsg, { conn, db }) => {
        const pendingVerif = db.list().verif[replyMsg.sender];

        if (!pendingVerif) return replyMsg.reply(`❌ Sesi verifikasi tidak ditemukan. Silakan daftar ulang.`);
        if (Date.now() - pendingVerif.timestamp > 300000) {
            delete db.list().verif[replyMsg.sender];
            await db.save();
            return replyMsg.reply(`❌ Kode verifikasi telah hangus. Silakan daftar ulang.`);
        }
        if (replyMsg.text?.trim() !== pendingVerif.code) {
            return replyMsg.reply(`❌ Kode verifikasi salah. Coba lagi.`);
        }

        const user = db.list().user[replyMsg.sender] || {};
        db.list().user[replyMsg.sender] = {
            ...user,
            name: pendingVerif.name,
            age: pendingVerif.age,
            regTime: Date.now(),
            registered: true
        };
        
        delete db.list().verif[replyMsg.sender];
        await db.save();
        
        const successMsg = `✅ *Pendaftaran Berhasil!*\n\nSelamat datang, *${pendingVerif.name}*!\n• Nama: *${pendingVerif.name}*\n• Umur: *${pendingVerif.age} tahun*`;
        await replyMsg.reply(successMsg);
    };

  } else if (command === 'regmail') {
    const [name, ageInput, email] = (text || '').split('.');
    if (!name || !ageInput || !email || !email.includes('@')) {
      return m.reply(`📄 *Format salah!*\nContoh: *${usedPrefix}regmail Nama.Umur.email@gmail.com*`);
    }
    const age = parseInt(ageInput);

    try {
      const verificationCode = _.random(100000, 999999).toString();
      await sendVerificationEmail(email, verificationCode);

      db.list().verif[m.sender] = {
          name: name.trim(),
          age,
          code: verificationCode,
          timestamp: Date.now(),
          email: email
      };
      await db.save();

      const sentMsg = await m.reply(`✅ *Kode verifikasi telah dikirim ke ${email}*.\nPeriksa kotak masuk/spam, lalu **balas pesan ini** dengan kode tersebut.`);
      
      global.sesiInteraktif = global.sesiInteraktif || {};
      // Sesi interaktif juga digunakan untuk verifikasi email
      global.sesiInteraktif[sentMsg.key.id] = async (replyMsg, { conn, db }) => {
          // Logika verifikasi sama seperti di atas
          const pendingVerif = db.list().verif[replyMsg.sender];
          if (!pendingVerif) return replyMsg.reply(`❌ Sesi verifikasi tidak ditemukan.`);
          if (Date.now() - pendingVerif.timestamp > 300000) {
              delete db.list().verif[replyMsg.sender];
              await db.save();
              return replyMsg.reply(`❌ Kode verifikasi telah hangus.`);
          }
          if (replyMsg.text?.trim() !== pendingVerif.code) {
              return replyMsg.reply(`❌ Kode verifikasi salah.`);
          }
          const user = db.list().user[replyMsg.sender] || {};
          db.list().user[replyMsg.sender] = {
              ...user,
              name: pendingVerif.name,
              age: pendingVerif.age,
              regTime: Date.now(),
              registered: true
          };
          delete db.list().verif[replyMsg.sender];
          await db.save();
          const successMsg = `✅ *Pendaftaran Berhasil!*\n\nSelamat datang, *${pendingVerif.name}*!`;
          await replyMsg.reply(successMsg);
      };

    } catch (e) {
      console.error('Nodemailer Error:', e);
      return m.reply(`❌ *Gagal mengirim email verifikasi.*\nPastikan kredensial email di file plugin sudah benar.`);
    }
  }
};

handler.command = ['daftar', 'reg', 'register', 'regmail']; // 'verif' sudah dihapus
handler.category = 'general';
handler.description = 'Mendaftar sebagai pengguna bot dengan verifikasi.';

module.exports = handler;