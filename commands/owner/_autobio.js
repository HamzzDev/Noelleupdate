const settings = require('../../settings');

// Fungsi helper untuk format uptime
function clockString(ms) {
    let d = isNaN(ms) ? '--' : Math.floor(ms / 86400000);
    let h = isNaN(ms) ? '--' : Math.floor(ms / 3600000) % 24;
    let m = isNaN(ms) ? '--' : Math.floor(ms / 60000) % 60;
    let day = d > 0 ? `${d} Hari, ` : '';
    return `${day}${h} Jam, ${m} Menit`;
}

let lastBio = '';
let isBioRunning = false;

const handler = m => m;

// Gunakan handler.all agar berjalan di setiap pesan
handler.all = async function (m, { conn }) {
    // Pastikan interval hanya berjalan sekali
    if (isBioRunning) return;
    isBioRunning = true;

    setInterval(async () => {
        // Pastikan koneksi bot masih aktif
        if (!conn || !conn.user) return;

        try {
            const fitur = Object.values(global.plugins).filter(p => p.command);
            const uptime = clockString(process.uptime() * 1000);
            const ownerName = "HamzzDev"; // Ambil dari settings jika ada, atau hardcode
            
            const bio = `⬟ Aktif: ${uptime}\n❲ ⬟Mode: Publik ❳ ❲ ${fitur.length} Fitur ❳━❲ 👑Owner: ${ownerName} ❳`;

            // Hanya update jika bio berubah
            if (bio !== lastBio) {
                await conn.updateProfileStatus(bio);
                lastBio = bio;
            }
        } catch (e) {
            console.error("Gagal memperbarui bio:", e);
        }
    }, 5 * 60 * 1000); // Setiap 5 menit
};

module.exports = handler;