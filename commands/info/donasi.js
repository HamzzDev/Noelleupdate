const axios = require('axios');
const crypto = require('crypto');

// --- KONFIGURASI ---
// Sebaiknya pindahkan ini ke file settings.js jika Anda ingin lebih rapi
const CONFIG = {
  apiKey: 'PAYKU_62B7A34E8F7EB28CD3ACA9140A4A2F0B',
  secretKey: 'a9bcd7ff4933ee15d23515cac4735c4b253525c2f02644b1c486a64452942e20',
  baseURL: 'https://payku.my.id',
  minAmount: 1000,
  maxChecks: 60, // Total waktu cek = 60 * 5 detik = 5 menit
  checkInterval: 5000 // 5 detik
};

// --- Inisialisasi Global ---
if (!global.activeDonations) global.activeDonations = new Map();

// --- FUNGSI HELPER UNTUK API PAYKU ---

const generateSignature = (data, secretKey) => {
  const sortedKeys = Object.keys(data).sort();
  const stringToSign = sortedKeys.map(k => `${k}=${data[k]}`).join('&');
  return crypto.createHmac('sha256', secretKey).update(stringToSign).digest('hex');
};

const createHeaders = (data, timestamp) => {
  const signature = generateSignature(data, CONFIG.secretKey);
  return {
    'x-api-key': CONFIG.apiKey,
    'x-signature': signature,
    'x-timestamp': timestamp,
    'Content-Type': 'application/json'
  };
};

const sanitizeUserId = userId => userId.replace(/[^0-9]/g, '');

const createDonation = async (nominal, userId, pushname) => {
  const timestamp = Date.now().toString();
  const sanitizedUserId = sanitizeUserId(userId);
  const donationData = {
    external_id: `SUPPORT-${sanitizedUserId}-${Date.now()}`,
    amount: nominal,
    description: `Support Developer Bot Rp${nominal.toLocaleString()}`,
    customer_name: pushname || userId.split('@')[0],
    customer_email: `${sanitizedUserId}@gmail.com`,
    customer_phone: sanitizedUserId,
    timestamp
  };
  const headers = createHeaders(donationData, timestamp);

  const res = await axios.post(`${CONFIG.baseURL}/api/create-transaction`, donationData, { headers });
  if (!res.data.success) throw new Error(res.data.message || 'Gagal membuat donasi');
  return res.data.data;
};

const checkDonationStatus = async (transactionId) => {
  const timestamp = Date.now().toString();
  const data = { timestamp };
  const stringToSign = Object.keys(data).sort().map(k => `${k}=${data[k]}`).join('&');
  const signature = crypto.createHmac('sha256', CONFIG.secretKey).update(stringToSign).digest('hex');
  const headers = { 'x-api-key': CONFIG.apiKey, 'x-signature': signature, 'x-timestamp': timestamp };

  const res = await axios.get(`${CONFIG.baseURL}/api/transaction/${transactionId}`, { headers });
  if (!res.data.success) throw new Error(res.data.message || 'Gagal mengecek status donasi');
  return res.data.data;
};

const cancelDonation = async (transactionId) => {
    const timestamp = Date.now().toString();
    const data = { transaction_id: transactionId, timestamp };
    const headers = createHeaders(data, timestamp);

    const res = await axios.post(`${CONFIG.baseURL}/api/transaction/${transactionId}/cancel`, {}, { headers });
    if (!res.data.success) throw new Error(res.data.message || 'Gagal membatalkan donasi');
    return res.data.message;
};


// --- FUNGSI FORMAT PESAN ---

const formatDonationMessage = (trx, command) => `🤖 *SUPPORT DEVELOPER BOT*

┌─────────────────────────
│ 🆔 *ID Donasi:* ${trx.transaction_id}
│ 💰 *Jumlah:* Rp${trx.amount.toLocaleString()}
│ 💸 *Biaya Admin:* Rp${trx.fee.toLocaleString()}
│ 🧾 *Total Bayar:* Rp${trx.total_amount.toLocaleString()}
│ ⏰ *Expired:* 5 menit
└─────────────────────────

📱 *Scan QR Code di atas untuk Support!*

💡 *Donasi Anda akan digunakan untuk:*
• 🔧 Maintenance & Update Bot
• 🖥️ Biaya Server & Hosting
• ⚡ Peningkatan Performa
• 🆕 Pengembangan Fitur Baru

🙏 _Terima kasih telah mendukung pengembangan bot ini!_
⏳ _Bot akan mengecek pembayaran secara otomatis._
❌ _Ketik *.${command} cancel* untuk membatalkan._`;

const formatSuccessMessage = (data) => `✅ *DONASI BERHASIL DITERIMA!*

🎉 *Terima kasih atas dukungan Anda!*
💝 *Support Anda sangat berarti untuk pengembangan bot*

┌─────────────────────────
│ 💳 *Metode:* ${data.payment_method}
│ ⏰ *Waktu:* ${data.paid_at}
│ 🎯 *Status:* Berhasil
└─────────────────────────

🚀 *Dengan dukungan Anda, bot akan terus berjalan stabil dan mendapatkan update fitur terbaru.*`;


// --- FUNGSI POLLING (CEK OTOMATIS) ---

const pollDonationStatus = async (transactionId, userId, conn, m, db) => {
  let status = 'pending';
  let tries = 0;

  while (status === 'pending' && tries < CONFIG.maxChecks) {
    await new Promise(r => setTimeout(r, CONFIG.checkInterval));
    if (!global.activeDonations.has(userId)) return;

    try {
      const statusData = await checkDonationStatus(transactionId);
      status = statusData.status;
      tries++;

      if (status === 'paid') {
        global.activeDonations.delete(userId);
        await conn.sendMessage(m.chat, { text: formatSuccessMessage(statusData) }, { quoted: m });

        // Notifikasi ke semua owner dari database
        const owners = db.list().owner || [];
        for (let owner of owners) {
          await conn.sendMessage(owner, {
            text: `💰 *NOTIFIKASI DONASI*\n\nDari: @${userId.split('@')[0]}\nJumlah: Rp${statusData.amount.toLocaleString()}\nWaktu: ${statusData.paid_at}\n\nTerima kasih atas dukungannya! 🙏`,
            mentions: [userId]
          }).catch(e => console.log(`Gagal kirim notifikasi donasi ke owner ${owner}:`, e));
        }
        return;
      }
    } catch (err) {
      console.error(`Error saat cek donasi (percobaan ${tries}):`, err);
    }
  }

  if (global.activeDonations.has(userId)) {
    global.activeDonations.delete(userId);
    await m.reply(`⚠️ *Donasi belum diterima setelah 5 menit.*\n\nQR Code telah expired. Silakan coba lagi jika masih ingin mendukung.\n\nTerima kasih atas niat baik Anda!`);
  }
};


// --- HANDLER UTAMA ---

const handler = async (m, { conn, text, command, db }) => {
  const userId = m.sender;
  const pushname = m.pushName || 'User';

  if (!text) {
    return m.reply(`🤖 *SUPPORT DEVELOPER BOT*

📝 *Cara berdonasi:*
 • .donasi 10000
 • .donasi cancel (untuk membatalkan)

💡 *Donasi minimal:* Rp${CONFIG.minAmount.toLocaleString()}

🎯 *Donasi digunakan untuk:*
 • Maintenance & Update Bot
 • Biaya Server & Hosting
 • Pengembangan Fitur Baru

🙏 _Terima kasih atas dukungan Anda!_`);
  }

  if (text.toLowerCase() === 'cancel') {
    const donation = global.activeDonations.get(userId);
    if (!donation) return m.reply('❌ Tidak ada donasi aktif yang bisa dibatalkan.');
    try {
      await cancelDonation(donation.transactionId);
      global.activeDonations.delete(userId);
      return m.reply(`✅ *Donasi berhasil dibatalkan!*`);
    } catch (e) {
      global.activeDonations.delete(userId);
      return m.reply(`⚠️ Donasi dibatalkan. ${e.message}`);
    }
  }

  const nominal = parseInt(text);
  if (isNaN(nominal) || nominal < CONFIG.minAmount) {
    return m.reply(`❌ *Jumlah donasi minimal Rp${CONFIG.minAmount.toLocaleString()}*\n\n📝 Contoh: .donasi 10000`);
  }

  if (global.activeDonations.has(userId)) {
    const donation = global.activeDonations.get(userId);
    return m.reply(`❌ *Anda masih memiliki donasi yang aktif!*\n\nID: \`${donation.transactionId}\`\nJumlah: Rp${donation.amount.toLocaleString()}\n\nKetik *.donasi cancel* untuk membatalkan.`);
  }

  try {
    const donation = await createDonation(nominal, userId, pushname);
    global.activeDonations.set(userId, {
      transactionId: donation.transaction_id,
      amount: donation.amount
    });

    // Mengirim gambar QRIS beserta caption
    await conn.sendMessage(m.chat, {
      image: { url: donation.qris_url },
      caption: formatDonationMessage(donation, command)
    }, { quoted: m });

    // Memulai pengecekan status di latar belakang
    pollDonationStatus(donation.transaction_id, userId, conn, m, db);

  } catch (e) {
    console.error('Gagal membuat donasi:', e);
    m.reply(`❌ *Gagal membuat donasi:* ${e.message}`);
  }
};

handler.command = ['donasi', 'donate'];
handler.category = 'info';
handler.description = 'Dukung developer bot agar tetap semangat update.';
handler.owner = false;

module.exports = handler;