const { jidDecode } = require("@whiskeysockets/baileys");
const db = require('./db');
const env = require("../settings");

const decodeJid = (jid) => {
  if (!jid) return jid;
  try {
    const decode = jidDecode(jid);
    return decode?.user && decode?.server ? decode.user + "@" + decode.server : jid;
  } catch (e) {
    console.error('Error saat decode JID:', e);
    return jid;
  }
};

async function handleMessage(m, { conn, usedPrefixList = ['.', '!', '/'] }) {
  try {
    let body = m.message?.conversation || m.message?.extendedTextMessage?.text || '';

    // --- START: HANDLER TOMBOL UNIVERSAL ---
    if (m.message) {
      // 1. Menangani tombol balasan cepat & list biasa
      let buttonId = m.message.buttonsResponseMessage?.selectedButtonId || 
                     m.message.listResponseMessage?.singleSelectReply?.selectedRowId || 
                     m.message.templateButtonReplyMessage?.selectedId;
      if (buttonId) {
        body = buttonId;
      }

      // 2. Menangani tombol daftar interaktif (nativeFlowInfo) yang lebih kompleks
      if (m.message.interactiveResponseMessage) {
        try {
          const paramsJson = m.message.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson;
          const interactiveId = JSON.parse(paramsJson).id;
          if (interactiveId) {
            body = interactiveId;
          }
        } catch (e) {
          console.error("Gagal parsing interactive response:", e);
        }
      }
    }
    // --- AKHIR: HANDLER TOMBOL UNIVERSAL ---
    
    m.reply = (txt) => conn.sendMessage(m.chat, { text: txt }, { quoted: m });
    
    if (m.quoted && global.sesiInteraktif?.[m.quoted.key.id]) {
      let callback = global.sesiInteraktif[m.quoted.key.id];
      delete global.sesiInteraktif[m.quoted.key.id];
      return callback(m, { conn, db });
    }

    if (!body) return;

    let user = db.list().user[m.sender] ||= {
      exp: 0, limit: 10, money: 0, premium: false, name: m.pushName || 'Unknown',
    };

    let group = m.isGroup ? db.list().group[m.chat] ||= {
      welcome: false, mute: false,
    } : null;

    db.save();
    
    for (let plugin of global.plugins) {
      if (typeof plugin.all === 'function') {
        try {
          await plugin.all.call(conn, m, { conn, db, isAdmin: m.isAdmin, isBotAdmin: m.isBotAdmin });
        } catch (e) {
          console.error(`Error in 'all' hook for plugin:`, e);
        }
      }
    }
    
    let prefix = usedPrefixList.find(p => body.startsWith(p));
    if (!prefix) {
      for (let plugin of global.plugins) {
        if (typeof plugin.onMessage === 'function') {
          try { await plugin.onMessage(m, { conn, db }); } catch (e) { console.error(e); }
        }
      }
      return;
    }

    let args = body.slice(prefix.length).trim().split(/ +/);
    let command = args.shift().toLowerCase();
    let text = args.join(' ');
    
    const isOwner = [
      ...(env.owner || []).map(a => a + "@s.whatsapp.net"),
      ...(db.list().owner || []),
      decodeJid(conn.user.id)
    ].includes(m.sender);

    let plugin = global.plugins.find(p => p.command && p.command.includes(command));
    if (!plugin) return;

    if (typeof plugin.before === 'function') {
      let stop = await plugin.before(m, { conn, args, usedPrefix: prefix, command, db, text });
      if (stop) return;
    }

    if (plugin.owner && !isOwner) return m.reply('Fitur ini khusus Owner!');
    if (plugin.premium && !user.premium) return m.reply('Fitur ini khusus Premium!');
    if (plugin.group && !m.isGroup) return m.reply('Fitur ini hanya untuk Grup!');
    if (plugin.admin && !(m.isAdmin || isOwner)) return m.reply('Fitur ini khusus Admin Grup!');
    if (plugin.botAdmin && !m.isBotAdmin) return m.reply('Bot harus Admin dulu!');
    if (plugin.register && !user.registered) return m.reply('Silakan daftar dulu dengan .daftar');
    if (plugin.limit && !isOwner) {
      if (user.limit <= 0) return m.reply('Limit kamu habis!');
      user.limit--;
    }
    
    try {
      await plugin(m, { conn, args, usedPrefix: prefix, command, db, isBotAdmin: m.isBotAdmin, isAdmin: m.isAdmin, text });
      incrementCommand(command);
    } catch (err) {
      console.error('Error Command:', err);
      m.reply('Terjadi error: ' + err.message);
      for (let owner of db.list().owner) {
        await conn.sendMessage(owner, { text: `❌ Error pada command *${command}*:\n\n${err.stack}` });
      }
    }

  } catch (e) {
    console.error('Error Handler:', e);
  }
}

global.stats = global.stats || {};
function incrementCommand(cmd) {
  global.stats[cmd] = (global.stats[cmd] || 0) + 1;
}

module.exports = handleMessage;