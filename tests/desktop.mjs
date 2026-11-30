import { _electron as electron } from '@playwright/test';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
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
  const changed={...project,name:'Reaberto no desktop'};
  await writeFile(projectPath,JSON.stringify(changed));
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},projectPath);
  await page.getByRole('button',{name:'Abrir',exact:true}).click();
  await page.getByRole('heading',{name:'Seção 01'}).waitFor();
  assert.equal(await page.getByRole('textbox',{name:'Nome do estudo',exact:true}).inputValue(),'Reaberto no desktop');
  await mkdir('test-results',{recursive:true});
  await page.screenshot({path:'test-results/desktop.png'});
  assert.deepEqual(errors,[]);
  console.log('Electron: viewport, isolamento do renderer, abrir/salvar nativo e GLB passaram.');
} finally {
  if(app) { await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{}); }
  await rm(dir,{recursive:true,force:true});
}
