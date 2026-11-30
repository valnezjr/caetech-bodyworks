const test=require('node:test');
const assert=require('node:assert/strict');
const {runProcess,validatePayload,exportBundle}=require('../electron/bridge.cjs');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');

test('processo externo recebe argumentos literais, preserva logs e reporta falhas',async()=>{
  const argument='caminho com espaço; $(texto)';
  const logs=await runProcess(process.execPath,['-e','process.stdout.write(process.argv[1])',argument]);
  assert.equal(logs,argument);
  await assert.rejects(runProcess(process.execPath,['-e','console.error("falha de conversão");process.exit(7)']),error=>error.message.includes('7')&&error.logs.includes('falha de conversão'));
  await assert.rejects(runProcess('/arquivo/blender-inexistente',[]),/executar Blender/);
});
test('cancelamento e timeout encerram o filho',async()=>{
  const controller=new AbortController();
  const pending=runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{signal:controller.signal});
  setTimeout(()=>controller.abort(),100);
  await assert.rejects(pending,/cancelada/);
  await assert.rejects(runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{timeout:100}),/Tempo limite/);
});
test('entrada inválida é rejeitada e falha não deixa pacote parcial',async()=>{
  assert.throws(()=>validatePayload(new Uint8Array(30),'{}'),/Cabeçalho/);
  const bytes=Buffer.alloc(24);bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(24,8);
  const projectText=JSON.stringify({format:'caetech-bodyworks',version:2,name:'Teste'});
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'bodyworks-bridge-failure-'));
  try {
    await fs.writeFile(path.join(dir,'preservar.txt'),'original');
    const result=await exportBundle({executable:process.execPath,parent:dir,bytes,projectText});
    assert.equal(result.ok,false);assert.match(result.error,/Blender/);
    assert.deepEqual(await fs.readdir(dir),['preservar.txt']);
    assert.equal(await fs.readFile(path.join(dir,'preservar.txt'),'utf8'),'original');
  } finally {await fs.rm(dir,{recursive:true,force:true});}
});

test('falha depois de iniciar conversão remove arquivos intermediários',{skip:process.platform==='win32'},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'bodyworks-converter-failure-'));
  try {
    const executable=path.join(dir,'blender de teste');
    await fs.writeFile(executable,`#!${process.execPath}\nconst fs=require('node:fs');const path=require('node:path');if(process.argv.includes('--version')){console.log('Blender 4.5.17');process.exit(0);}fs.writeFileSync(path.join(process.argv.at(-1),'Body.fbx'),'parcial');console.error('falha depois de iniciar');process.exit(7);\n`,{mode:0o755});
    const bytes=Buffer.alloc(24);bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(24,8);
    const projectText=JSON.stringify({format:'caetech-bodyworks',version:2,name:'Teste'});
    const result=await exportBundle({executable,parent:dir,bytes,projectText});
    assert.equal(result.ok,false);assert.match(result.logs,/falha depois de iniciar/);
    assert.deepEqual(await fs.readdir(dir),['blender de teste']);
  } finally {await fs.rm(dir,{recursive:true,force:true});}
});
