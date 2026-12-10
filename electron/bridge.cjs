const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');

function runProcess(executable,args,{signal,timeout=120_000,onLog=()=>{}}={}) {
  return new Promise((resolve,reject)=>{
    if(signal?.aborted) { reject(new Error('Conversão cancelada.'));return; }
    let logs='',reason='',forceTimer;
    const child=spawn(executable,args,{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
    function stop(message) { if(reason)return;reason=message;child.kill('SIGTERM');forceTimer=setTimeout(()=>child.kill('SIGKILL'),2000); }
    const cancel=()=>stop('Conversão cancelada.');
    signal?.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(()=>stop('Tempo limite da conversão excedido.'),timeout);
    function output(chunk) { const text=chunk.toString();logs=(logs+text).slice(-256_000);onLog(text.slice(-16_000)); }
    child.stdout.on('data',output);child.stderr.on('data',output);
    function clean() {clearTimeout(timer);clearTimeout(forceTimer);signal?.removeEventListener('abort',cancel);}
    child.once('error',error=>{clean();reject(Object.assign(new Error(`Não foi possível executar Blender: ${error.message}`),{logs}));});
    child.once('close',code=>{
      clean();
      if(reason||code!==0) reject(Object.assign(new Error(reason||`Blender encerrou com código ${code}.`),{logs}));
      else resolve(logs);
    });
  });
}

async function probe(executable) {
  const output=await runProcess(executable,['--version'],{timeout:10_000});
  const version=output.match(/^Blender (\d+\.\d+\.\d+[^\r\n]*)/m)?.[1];
  if(!version) throw new Error('O arquivo selecionado não foi identificado como Blender.');
  return {available:true,path:executable,version};
}
async function findBlender(preferred) {
  const candidates=[preferred,process.env.BODYWORKS_BLENDER];
  for(const dir of (process.env.PATH||'').split(path.delimiter)) if(dir) candidates.push(path.join(dir,process.platform==='win32'?'blender.exe':'blender'));
  if(process.platform==='linux') {
    const base=path.join(os.homedir(),'.local/opt');
    const names=await fs.readdir(base).catch(()=>[]);
    for(const name of names.filter(n=>/^blender-[\d.]+-linux-x64$/.test(n)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}))) candidates.push(path.join(base,name,'blender'));
  }
  if(process.platform==='darwin') candidates.push('/Applications/Blender.app/Contents/MacOS/Blender');
  if(process.platform==='win32') {
    const base=path.join(process.env.ProgramFiles||'C:\\Program Files','Blender Foundation');
    for(const name of (await fs.readdir(base).catch(()=>[])).sort().reverse()) candidates.push(path.join(base,name,'blender.exe'));
  }
  for(const candidate of [...new Set(candidates.filter(Boolean))]) {
    try {await fs.access(candidate);return await probe(candidate);} catch { /* Próxima instalação candidata. */ }
  }
  return {available:false,path:null,version:''};
}

function validatePayload(data,text) {
  if(!(data instanceof Uint8Array)||data.byteLength<20||data.byteLength>20_000_000) throw new Error('Malha GLB inválida.');
  const bytes=Buffer.from(data);
  if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length) throw new Error('Cabeçalho GLB inválido.');
  if(typeof text!=='string'||Buffer.byteLength(text)>1_000_000) throw new Error('Projeto inválido.');
  const p=JSON.parse(text);
  if(p.format!=='caetech-bodyworks'||![1,2,3].includes(p.version)||typeof p.name!=='string') throw new Error('Projeto inválido.');
  return p;
}

async function exportBundle({executable,parent,bytes,projectText,signal,onLog=()=>{},timeout=120_000}) {
  const project=validatePayload(bytes,projectText);
  const name=project.name.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,60)||'Carroceria';
  let staging;
  try {
    const blender=await probe(executable);
    if(signal?.aborted) throw new Error('Conversão cancelada.');
    staging=await fs.mkdtemp(path.join(parent,'.bodyworks-'));
    await fs.writeFile(path.join(staging,'Body.glb'),bytes,{flag:'wx'});
    await fs.writeFile(path.join(staging,'project.caebody'),projectText,{flag:'wx'});
    onLog(`Blender ${blender.version}\nPreparando FBX intermediário…\n`);
    const logs=await runProcess(executable,['--background','--factory-startup','--disable-autoexec','--python-exit-code','1',
      '--python',path.join(__dirname,'../scripts/blender_bridge.py'),'--',staging],{signal,timeout,onLog});
    if(signal?.aborted) throw Object.assign(new Error('Conversão cancelada.'),{logs});
    const fbx=await fs.readFile(path.join(staging,'Body.fbx'));
    if(fbx.length<100||fbx.toString('ascii',0,18)!=='Kaydara FBX Binary') throw Object.assign(new Error('Blender não produziu um FBX binário válido.'),{logs});
    const report=JSON.parse(await fs.readFile(path.join(staging,'report.json'),'utf8'));
    if(report.roundtripPassed!==true) throw Object.assign(new Error('A verificação de ida e volta do FBX falhou.'),{logs});
    const manifest={format:'caetech-bodyworks-export',version:1,generator:'Caetech Bodyworks 0.7',createdAt:new Date().toISOString(),
      projectName:project.name,projectVersion:project.version,blenderVersion:blender.version,
      files:['Body.glb','Body.fbx','project.caebody','report.json','conversion.log','manifest.json'],
      source:{units:'meters',axes:'X-longitudinal_Y-up_Z-lateral',front:'-X'},
      fbx:{units:'meters',axes:'X-lateral_Y-longitudinal_Z-up',front:'-Y',unitScaleFactor:100},
      sdkValidated:false,geometryOnly:true,
      pending:['SDK e cooking','UVs pelt e canais exigidos pelo jogo','materiais específicos do Automation','rigging e morphs'],
      report};
    await fs.writeFile(path.join(staging,'conversion.log'),logs);
    await fs.writeFile(path.join(staging,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    const destination=path.join(parent,`${name}-Bodyworks-${randomUUID().slice(0,8)}`);
    await fs.rename(staging,destination);staging=null;
    return {ok:true,canceled:false,directory:destination,logs,report};
  } catch(error) {
    return {ok:false,canceled:signal?.aborted??false,error:error.message,logs:error.logs||''};
  } finally {if(staging) await fs.rm(staging,{recursive:true,force:true});}
}
module.exports={runProcess,probe,findBlender,exportBundle,validatePayload};
