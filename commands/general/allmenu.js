const moment = require('moment-timezone');
const settings = require('../../settings');

const handler = async (m, { conn, usedPrefix, db }) => {
  moment.tz.setDefault('Asia/Jakarta');
  let now = moment();

  const userName = m.pushName || 'Kak';
  const { greeting, emoji } = (() => {
    const hour = now.hour();
    if (hour >= 6 && hour < 11) return { greeting: 'ɢᴏᴏᴅ ᴍᴏʀɴɪɴɢ', emoji: '🌅' };
    if (hour >= 11 && hour < 15) return { greeting: 'ɢᴏᴏᴅ ᴀғᴛᴇʀɴᴏᴏɴ', emoji: '🖼' };
    if (hour >= 15 && hour < 18) return { greeting: 'ɢᴏᴏᴅ ᴇᴠᴇɴɪɴɢ', emoji: '🌆' };
    return { greeting: 'ɢᴏᴏᴅ ɴɪɢʜᴛ', emoji: '🌃' };
  })();

  const categories = {};
  const allCommands = [];

  // Mengelompokkan plugin berdasarkan category
  Object.values(global.plugins)
    .filter(plugin => plugin && plugin.command && plugin.category && !plugin.owner)
    .forEach(plugin => {
      const cat = plugin.category.charAt(0).toUpperCase() + plugin.category.slice(1);
      if (!categories[cat]) categories[cat] = [];
      
      const commands = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
      categories[cat].push(...commands);
      allCommands.push(...commands);
    });

  const totalPlugins = Object.values(global.plugins).length;
  
  const header = `┌─〔 *ɴᴏᴇʟʟᴇ-ᴍᴅ* 〕
│ ${emoji} ${greeting}, ${userName}!
│ ᴅɪʙᴀᴡᴀʜ ɪɴɪ ᴀᴅᴀʟᴀʜ ᴅᴀғᴛᴀʀ sᴇᴍᴜᴀ ᴘᴇʀɪɴᴛᴀʜ ɴᴏᴇʟʟᴇ-ᴍᴅ
│ sᴇʟᴀᴍᴀᴛ ᴍᴇɴɢɢᴜɴᴀᴋᴀɴ ғɪᴛᴜʀ ʏᴀɴɢ ᴛᴇʀsᴇᴅɪᴀ🥰
└───────────────
┌─〔 📊 ʙᴏᴛ sᴛᴀᴛs 〕
│ ✧ ᴘʟᴜɢɪɴs : ${totalPlugins}
│ ✧ ғɪᴛᴜʀ    : ${allCommands.length}
└───────────────`;

  const ownerInfo = `┌─〔 🎓 ᴏᴡɴᴇʀ ɪɴғᴏ 〕
│ ✧ ɴᴀᴍᴇ    : HamzzDev
│ ✧ ɢɪᴛʜᴜʙ  : ${settings.lynk || '-'}
└───────────────`;

  const footer = `┌─〔 ⚙️ sʏsᴛᴇᴍ 〕
│ ✧ ᴛɪᴍᴇ    : ${now.format('HH:mm:ss')}
└───────────────
   *ʟᴀᴘᴏʀᴋᴀɴ ᴋᴇᴘᴀᴅᴀ ᴏᴡɴᴇʀ ᴊɪᴋᴀ ᴍᴇɴᴇᴍᴜᴋᴀɴ ᴇʀʀᴏʀ ᴀᴛᴀᴜ ʙᴜɢ*
   ${now.format('DD MMMM YYYY')}
✨ *Noelle-MD* • © _HamzzDev_`;

  const allMenu = Object.keys(categories).sort().map(cat => {
    const commands = categories[cat]
      .map(cmd => `│ ⚡ ${usedPrefix}${cmd}`)
      .join('\n');
    return `┌─〔 📑 ${cat.toUpperCase()} 〕\n${commands}\n└───────────────`;
  }).join('\n\n');

  const fullMessage = `${header}\n\n${allMenu}\n\n${ownerInfo}\n${footer}`;

  try {
    await conn.sendMessage(m.chat, {
      video: { url: 'https://cdn.wbk.digital/files/upload-1756147810861' },
      mimetype: 'video/mp4',
      caption: fullMessage,
      gifPlayback: true,
      mentions: [m.sender],
      contextInfo: {
        forwardingScore: 999,
        isForwarded: true,
        externalAdReply: {
          title: 'Noelle-MD AllMenu',
          body: 'HamzzDev',
          thumbnailUrl: 'https://cdn.wbk.digital/files/upload-1756147506152',
          sourceUrl: 'https://whatsapp.com/channel/0029Vaxfn57Jpe8nkfCU7p27',
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m });

    await conn.sendMessage(m.chat, {
      audio: { url: 'https://cdn.wbk.digital/files/upload-1756147671086' },
      mimetype: 'audio/mp4',
      ptt: true
    }, { quoted: m });

  } catch (e) {
    console.error('Error saat mengirim menu video:', e);
    // Fallback jika pengiriman video gagal
    await conn.sendMessage(m.chat, {
      text: fullMessage,
      mentions: [m.sender]
    }, { quoted: m });
  }
};

handler.command = ['allmenu'];
handler.category = 'general';
handler.description = 'Menampilkan semua menu bot secara lengkap.';
handler.register = true;

module.exports = handler;