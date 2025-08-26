const handler = async (m, { conn, db }) => {
    const user = db.list().user[m.sender];

    // Cek apakah pengguna sudah terdaftar
    if (!user || !user.registered) {
        return m.reply('Anda belum terdaftar.');
    }

    // Hapus data pendaftaran dari database
    // Kita hanya perlu mengubah status `registered` menjadi false
    // dan menghapus data spesifik pendaftaran
    user.registered = false;
    delete user.name;
    delete user.age;
    delete user.regTime;
    
    await db.save(); // Simpan perubahan ke database

    m.reply('Anda berhasil unreg dan data pendaftaran Anda telah dihapus. Anda bisa mendaftar kembali kapan saja.');
};

handler.command = ['unreg', 'unregister'];
handler.category = 'general';
handler.description = 'Menghapus status pendaftaran Anda.';
handler.register = true; // Hanya bisa digunakan oleh user yang sudah terdaftar

module.exports = handler;