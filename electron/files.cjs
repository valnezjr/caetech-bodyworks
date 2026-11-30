const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

async function atomicWrite(destination, content) {
  const temp = path.join(path.dirname(destination), `.${path.basename(destination)}.${randomUUID()}.tmp`);
  try {
    await fs.writeFile(temp, content, { flag: 'wx' });
    await fs.rename(temp, destination);
  } finally {
    await fs.unlink(temp).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}
async function readLimited(file) {
  if ((await fs.stat(file)).size > 1_000_000) throw new Error('Arquivo excede 1 MB.');
  return fs.readFile(file, 'utf8');
}
module.exports = { atomicWrite, readLimited };
