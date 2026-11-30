import { _electron as electron, expect } from '@playwright/test';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir=await mkdtemp(path.join(tmpdir(),'bodyworks-desktop-'));
let app;
try {
  app=await electron.launch({args:['.',`--user-data-dir=${path.join(dir,'profile')}`],timeout:30000});
  const page=await app.firstWindow();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.getByRole('heading',{name:'Seção 04'}).waitFor();
  assert.equal(await page.evaluate(()=>typeof window.bodyworks?.saveProject),'function');
  assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
  assert.equal(await page.getByRole('alert').count(),0);
  const projectPath=path.join(dir,'Estudo acentuação.caebody');
  await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},projectPath);
  await page.getByRole('button',{name:'Salvar projeto',exact:true}).click();
  await page.getByRole('status').filter({hasText:'Projeto salvo em arquivo.'}).waitFor();
  const project=JSON.parse(await readFile(projectPath,'utf8'));
  assert.equal(project.sections.length,7);
  const glbPath=path.join(dir,'Carroceria.glb');
  await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},glbPath);
  await page.getByRole('button',{name:'Exportar GLB ↗',exact:true}).click();
  await page.getByRole('status').filter({hasText:'GLB exportado'}).waitFor();
  assert.equal((await readFile(glbPath)).toString('ascii',0,4),'glTF');
  await page.getByRole('button',{name:'Pacote 3D',exact:true}).click();
  const bundleDialog=page.getByRole('dialog',{name:'Exportar pacote 3D'});
  await bundleDialog.waitFor();
  const status=await page.evaluate(()=>window.bodyworks.blenderStatus());
  if(status.available) {
    await bundleDialog.getByText(`Blender ${status.version}`,{exact:true}).waitFor();
    await app.evaluate(({dialog},folder)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[folder]});},dir);
    await bundleDialog.getByRole('button',{name:'Gerar FBX e pacote',exact:true}).click();
    await bundleDialog.getByRole('status').filter({hasText:'Pacote 3D salvo'}).waitFor({timeout:120000});
    await expect(bundleDialog.getByRole('button',{name:'Gerar FBX e pacote',exact:true})).toBeEnabled();
    const bundle=(await readdir(dir)).find(name=>name.includes('-Bodyworks-'));
    assert.ok(bundle);
    const manifest=JSON.parse(await readFile(path.join(dir,bundle,'manifest.json'),'utf8'));
    assert.equal(manifest.sdkValidated,false);assert.equal(manifest.report.roundtripPassed,true);
    assert.equal(manifest.report.before.triangles,manifest.report.after.triangles);
    assert.ok(manifest.report.maximumPositionErrorMeters<.00001);
    assert.ok(manifest.report.maximumUVError<.00001);
    assert.deepEqual(manifest.report.before.materialTriangles,manifest.report.after.materialTriangles);
    const projectInBundle=JSON.parse(await readFile(path.join(dir,bundle,'project.caebody'),'utf8'));
    assert.deepEqual(projectInBundle,project);
    assert.equal((await readFile(path.join(dir,bundle,'Body.fbx'))).toString('ascii',0,18),'Kaydara FBX Binary');
    await mkdir('test-results',{recursive:true});
    await page.screenshot({path:'test-results/bridge-desktop.png'});
  } else {
    await bundleDialog.getByText('Blender não encontrado',{exact:true}).waitFor();
    assert.equal(await bundleDialog.getByRole('button',{name:'Gerar FBX e pacote'}).isDisabled(),true);
  }
  await bundleDialog.getByRole('button',{name:'Fechar',exact:true}).click();
  await bundleDialog.waitFor({state:'hidden'});
  const changed={...project,name:'Reaberto no desktop'};
  await writeFile(projectPath,JSON.stringify(changed));
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},projectPath);
  await page.getByRole('button',{name:'Abrir',exact:true}).click();
  await page.getByRole('heading',{name:'Seção 01'}).waitFor();
  assert.equal(await page.getByRole('textbox',{name:'Nome do estudo',exact:true}).inputValue(),'Reaberto no desktop');
  await mkdir('test-results',{recursive:true});
  await page.screenshot({path:'test-results/desktop.png'});
  assert.deepEqual(errors,[]);
  console.log(`Electron: viewport, isolamento, arquivos, GLB e ponte Blender ${status.available?'com conversão real':'sem instalação'} passaram.`);
} finally {
  if(app) { await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{}); }
  await rm(dir,{recursive:true,force:true});
}
