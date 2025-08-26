const moment = require('moment-timezone');
const os = require('os');
const fetch = require('node-fetch');
const { xpRange } = require('../../lib/levelling');
const settings = require('../../settings');

// Fungsi helper
function clockString(ms) {
    let h = isNaN(ms) ? '--' : Math.floor(ms / 3600000);
    let m = isNaN(ms) ? '--' : Math.floor(ms / 60000) % 60;
    let s = isNaN(ms) ? '--' : Math.floor(ms / 1000) % 60;
    return [h, m, s].map(v => v.toString().padStart(2, 0)).join(':');
}

function ucapan() {
    const time = moment.tz('Asia/Jakarta').format('HH');
    if (time >= 4 && time < 10) return "Ohayou, kakak! ☀️";
    if (time >= 10 && time < 15) return "Konnichiwa! Saatnya makan siang ya~ 🌤️";
    if (time >= 15 && time < 18) return "Konbanwa, kakak! Waktunya bersantai~ 🌇";
    return "Oyasumi, kakak! Jangan tidur terlalu malam ya 🌙";
}

const handler = async (m, { conn, usedPrefix, args, db }) => {
    const command = args[0]?.toLowerCase();

    const user = db.list().user[m.sender] || {};
    const level = user.level || 0;
    const exp = user.exp || 0;
    const { min, max } = xpRange(level);
    const name = m.pushName || 'User';
    const premium = user.premium ? '🫡 Premium' : '🥴 Gratisan';
    const role = user.role || 'Beginner';
    const tag = `@${m.sender.split('@')[0]}`;
    
    const uptime = clockString(process.uptime() * 1000);
    const platform = os.platform();
    const totalreg = Object.keys(db.list().user).length;
    const mode = 'Publik';

    // URL media
    const menuVideoUrl = 'https://cdn.wbk.digital/files/upload-1756159627786';
    const menuAudioUrl = 'https://cdn.wbk.digital/files/upload-1756159709835';
    const menuThumbnailUrl = 'https://cdn.wbk.digital/files/upload-1756159747352';

    const categories = {};
    Object.values(global.plugins)
        .filter(plugin => plugin && plugin.command && plugin.category && !plugin.owner)
        .forEach(plugin => {
            const cat = plugin.category.charAt(0).toUpperCase() + plugin.category.slice(1);
            if (!categories[cat]) categories[cat] = [];
            const commands = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
            categories[cat].push(...commands.flat());
        });

    if (!command || (command !== 'all' && command !== 'allmenu' && !Object.keys(categories).find(cat => cat.toLowerCase() === command))) {
        const mainCaption = `
*｡･:*:･ﾟ☆ Noelle-MD ☆ﾟ･:*:･｡*
💖 ${ucapan()} ${tag}!
───────────────────
> ᴜᴘᴛɪᴍᴇ: ${uptime}
> ᴍᴏᴅᴇ: ${mode}
> ᴘʟᴀᴛғᴏʀᴍ: ${platform}
> ᴜsᴇʀ: ${name} (${premium})
> ʟᴇᴠᴇʟ: ${level} | ᴇxᴘ: ${exp - min}/${max - min}
> ʀᴏʟᴇ: ${role}
> ᴛᴏᴛᴀʟ ᴘᴇɴɢɢᴜɴᴀ: ${totalreg}
───────────────────
*Mau cari apa nih, kakak? 🎀*
*Pilih dari daftar di bawah ya~*
`;
        let textMenu = mainCaption + '\n';
        textMenu += `*✿ Daftar Kategori:*\n\n`;
        textMenu += Object.keys(categories).sort().map(cat => `🌸 .menu ${cat.toLowerCase()}`).join('\n');
        textMenu += `\n\n*Kalau mau lihat semuanya, ketik .allmenu yaa~* 💖`;

        try {
            // Kirim video dengan thumbnail
            await conn.sendMessage(m.chat, {
                video: { url: menuVideoUrl },
                mimetype: 'video/mp4',
                gifPlayback: true,
                caption: textMenu,
                contextInfo: {
                    externalAdReply: {
                        title: '🌸 Noelle-MD - Menu 🎀',
                        body: 'Created By HamzzDev',
                        thumbnailUrl: menuThumbnailUrl,
                        sourceUrl: 'https://whatsapp.com/channel/0029Vaxfn57Jpe8nkfCU7p27',
                        mediaType: 1,
                        renderLargerThumbnail: true
                    }
                }
            }, { quoted: m });
            
            // Kirim audio terpisah
            await conn.sendMessage(m.chat, {
                audio: { url: menuAudioUrl },
                mimetype: 'audio/mpeg',
                ptt: true
            }, { quoted: m });
            
        } catch (e) {
            console.error('Error saat mengirim menu:', e);
            m.reply(textMenu); // Fallback ke teks biasa
        }
        return;
    }

    if (command === 'all' || command === 'allmenu') {
        let allCommandsText = `${ucapan()} ${name}, ini semua fitur yang Noelle punya yaa~ 💖\n\n`;
        for (const cat of Object.keys(categories).sort()) {
            allCommandsText += `*✿ Kategori ${cat}*\n`;
            const commands = categories[cat].map(cmd => `  🎀 ${usedPrefix}${cmd}`).join('\n');
            allCommandsText += `${commands}\n\n`;
        }
        allCommandsText += `_✨ Noelle-MD • © ${settings.author}_`;
        
        await conn.sendMessage(m.chat, { 
            text: allCommandsText,
            contextInfo: {
                externalAdReply: {
                    title: '🌸 Noelle-MD - Menu 🎀',
                    body: 'Created By HamzzDev',
                    thumbnailUrl: menuThumbnailUrl,
                    sourceUrl: 'https://whatsapp.com/channel/0029Vaxfn57Jpe8nkfCU7p27',
                    mediaType: 1,
                    renderLargerThumbnail: true
                }
            }
        }, { quoted: m });
        return;
    }
    
    const selectedCategory = Object.keys(categories).find(cat => cat.toLowerCase() === command);
    if (selectedCategory) {
        let categoryMenuText = `${ucapan()} ${name}, ini fitur-fitur di kategori *${selectedCategory}* yaa~ 💖\n\n`;
        const commands = categories[selectedCategory].map(cmd => `  🎀 ${usedPrefix}${cmd}`).join('\n');
        categoryMenuText += `${commands}\n\n`;
        categoryMenuText += `*Total: ${categories[selectedCategory].length} perintah*\n_✨ Noelle-MD • © Powered by HamzzDev_`;

        await conn.sendMessage(m.chat, { 
            text: categoryMenuText,
            contextInfo: {
                externalAdReply: {
                    title: `🌸 Menu ${selectedCategory} 🎀`,
                    body: 'Created By HamzzDev',
                    thumbnailUrl: menuThumbnailUrl,
                    sourceUrl: 'https://whatsapp.com/channel/0029Vaxfn57Jpe8nkfCU7p27',
                    mediaType: 1,
                    renderLargerThumbnail: true
                }
            }
        }, { quoted: m });
        return;
    }

    m.reply(`Maaf yaa kakak, kategori *${command}* tidak Noelle temukan. 😿\nKetik *.menu* untuk melihat daftar kategori.`);
};

handler.command = ['menu', 'help'];
handler.category = 'general';
handler.description = 'Menampilkan menu bot dengan kategori.';
handler.register = true;

module.exports = handler;