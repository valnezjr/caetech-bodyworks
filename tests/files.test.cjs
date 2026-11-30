const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {atomicWrite,readLimited}=require('../electron/files.cjs');

test('escrita substitui arquivo sem resíduos; falha preserva destino',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'bodyworks-files-'));
  try {
    const file=path.join(dir,'Estudo com espaço e acentuação.caebody');
    await atomicWrite(file,'primeiro');await atomicWrite(file,'segundo');
    assert.equal(await readLimited(file),'segundo');
    await assert.rejects(atomicWrite(file,undefined));
    assert.equal(await readLimited(file),'segundo');
    assert.deepEqual(await fs.readdir(dir),[path.basename(file)]);
    await fs.writeFile(file,'x'.repeat(1_000_001));
    await assert.rejects(readLimited(file),/excede/);
  } finally { await fs.rm(dir,{recursive:true,force:true}); }
});
