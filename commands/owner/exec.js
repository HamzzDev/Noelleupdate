const util = require('util');
const { exec } = require('child_process');

const handler = async (m, { conn, text, usedPrefix, command }) => {
  let output = '';
  const isEval = command.startsWith('>') || command.startsWith('=>');
  const isExec = command.startsWith('$');

  if (!text) {
    return m.reply(`Contoh:\n${usedPrefix}> console.log('hello world')\n${usedPrefix}=> 1 + 1\n${usedPrefix}$ ls -la`);
  }

  try {
    if (isEval) {
      let evalled;
      if (command.startsWith('=>')) {
        // Mode return langsung
        evalled = await eval(`(async () => { return ${text} })()`);
      } else {
        // Mode async
        evalled = await eval(`(async () => { ${text} })()`);
      }
      output = util.inspect(evalled, { depth: null });
    }

    if (isExec) {
      const execPromise = util.promisify(exec);
      const { stdout, stderr } = await execPromise(text);
      if (stderr) {
        output = `*Error:*\n${stderr}`;
      } else {
        output = stdout;
      }
    }

    m.reply(output || 'Done'); // Jika tidak ada output, balas dengan 'Done'

  } catch (e) {
    // Tangani error dan kirim sebagai balasan
    m.reply(`*Error:*\n${e.stack}`);
  }
};

handler.command = ['>', '=>', '$'];
handler.category = 'owner';
handler.description = 'Menjalankan kode JavaScript atau perintah terminal (khusus owner).';
handler.owner = true;

module.exports = handler;