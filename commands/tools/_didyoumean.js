const didyoumean = require('didyoumean');
const similarity = require('similarity');
const fetch = require('node-fetch');

// fungsi ubah text jadi aesthetic monospace bold italic
function toAesthetic(str) {
    const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    const aesthetic = [
        "𝙰","𝙱","𝙲","𝙳","𝙴","𝙵","𝙶","𝙷","𝙸","𝙹","𝙺","𝙻","𝙼","𝙽","𝙾","𝙿","𝚀","𝚁","𝚂","𝚃","𝚄","𝚅","𝚆","𝚇","𝚈","𝚉",
        "𝚊","𝚋","𝚌","𝚍","𝚎","𝚏","𝚐","𝚑","𝚒","𝚓","𝚔","𝚕","𝚖","𝚗","𝚘","𝚙","𝚚","𝚛","𝚜","𝚝","𝚞","𝚟","𝚠","𝚡","𝚢","𝚣"
    ];
    return str.split("").map(c => {
        const idx = normal.indexOf(c);
        return idx > -1 ? aesthetic[idx] : c;
    }).join("");
}

const handler = m => m;

handler.all = async function (m, { conn }) {
    try {
        if (!m.text || typeof m.text !== 'string') return;

        const prefix = m.text[0];
        if (!/^[!./#-]/.test(prefix)) return;

        const [cmdRaw] = m.text.slice(prefix.length).trim().split(/\s+/);
        const command = cmdRaw ? cmdRaw.toLowerCase() : '';
        if (!command) return;

        const allPlugins = Object.values(global.plugins);

        const allCommands = allPlugins
            .flatMap(plugin => {
                const cmd = plugin.command;
                if (!cmd) return [];
                return Array.isArray(cmd) ? cmd : [cmd];
            })
            .filter(c => typeof c === 'string')
            .map(c => c.toLowerCase());
        
        if (allCommands.includes(command)) return;

        const suggestion = didyoumean(command, allCommands);
        if (!suggestion) return;

        const score = similarity(command, suggestion);
        if (score < 0.4) return;

        const percent = parseInt(score * 100);

        const title = toAesthetic("Command Checker");
        const caption = `
╭───❏ 🔍 ${title}
│
│ ❓ 𝙺𝙰𝙼𝚄 𝙺𝙴𝚃𝙸𝙺:
│    ${prefix + command}
│
│ ✅ 𝙼𝙰𝙺𝚂𝚄𝙳 𝙺𝙰𝙼𝚄:
│    ${prefix + suggestion}
│
│ 📊 𝙺𝙴𝙼𝙸𝚁𝙸𝙿𝙰𝙽: ${percent}%
│
╰───❏ 𝙶𝚄𝙽𝙰𝙺𝙰𝙽 *.allmenu* 𝚄𝙽𝚃𝚄𝙺 𝙻𝙸𝙷𝙰𝚃 𝙵𝙸𝚃𝚄𝚁`.trim();

        const img = await fetch('https://cdn.wbk.digital/files/upload-1756162123812')
            .then(res => res.buffer());

        await conn.sendMessage(m.chat, {
            image: img,
            caption: caption,
            contextInfo: {
                externalAdReply: {
                    title: "🔍 Autocorrect System",
                    body: "Noelle mendeteksi command mirip!",
                    thumbnailUrl: "https://cdn.wbk.digital/files/upload-1756163305316",
                    sourceUrl: "https://chat.whatsapp.com/LZo3KVQhTwFFw7BJ3a4Bz6?mode=ac_t",
                    mediaType: 1,
                    renderLargerThumbnail: true
                }
            }
        }, { quoted: m });

    } catch (err) {
        console.error('[❌ Autocorrect Error]', err);
    }
};

module.exports = handler;