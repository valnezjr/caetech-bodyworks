import {_electron as electron} from '@playwright/test';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createBodyPreset} from '../src/core/body-presets.ts';
import {serializeProject} from '../src/core/project.ts';
const dir=await mkdtemp(path.join(tmpdir(),'bodyworks-wheel-sliders-'));let app;
try{
  const study=path.join(dir,'Sedã.caebody');await writeFile(study,serializeProject(createBodyPreset('sedan-modern')));
  app=await electron.launch({args:['.','--ozone-platform=headless','--headless',`--user-data-dir=${path.join(dir,'profile')}`],env:{...process.env,DISPLAY:'',WAYLAND_DISPLAY:''},timeout:30000});
  const page=await app.firstWindow(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const button=name=>page.getByRole('button',{name,exact:true}),checkbox=name=>page.getByRole('checkbox',{name,exact:true});
  await page.getByRole('heading',{name:'Seção 04',exact:true}).waitFor();
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});dialog.showMessageBox=async()=>({response:1});dialog.showMessageBoxSync=()=>1;},study);
  await button('Abrir').click();await page.getByText('Projeto aberto. Parâmetros restaurados.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Arcos de roda',exact:false}).first().click();
  await page.getByRole('tab',{name:'Volume',exact:true}).click();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')));
  let index=0;
  async function mesh(){
    const file=path.join(dir,`mesh-${index++}.glb`);
    await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},file);
    await button('Exportar GLB ↗').click();
    for(let i=0;i<100;i++){try{return await readFile(file);}catch{await new Promise(r=>setTimeout(r,100));}}
    throw new Error('GLB não foi gravado.');
  }
  async function slide(name,key='End'){
    const slider=page.getByRole('slider',{name,exact:true});await slider.scrollIntoViewIfNeeded();await slider.focus();await slider.press(key);await slider.blur();
  }
  let before=await mesh();
  await slide('Projeção lateral');
  let after=await mesh();
  assert.notDeepEqual(after,before,'mover Projeção lateral deve ativar o fender e alterar a malha exportada');
  assert.equal(await checkbox('Esculpir fender').isChecked(),true);
  console.log('Projeção lateral alterou a malha no Electron.');
  await page.locator('summary').filter({hasText:'Forma e perfil do volume'}).click();
  for(const name of ['Largura da crista','Altura da crista','Influência do fender','Suavidade da transição']){
    before=after;await slide(name,'ArrowRight');after=await mesh();assert.notDeepEqual(after,before,`${name}: slider sem efeito`);
  }
  await checkbox('Esculpir fender').uncheck();assert.equal((await saved()).wheelArches.axles.front.fender.enabled,false);
  await slide('Projeção lateral','ArrowLeft');assert.equal(await checkbox('Esculpir fender').isChecked(),true);
  await page.getByRole('tab',{name:'Borda',exact:true}).click();
  before=await mesh();await slide('Largura da borda');after=await mesh();assert.notDeepEqual(after,before,'ajustar a borda deve ativar seu acabamento');
  before=after;await slide('Projeção da borda');after=await mesh();assert.notDeepEqual(after,before,'Projeção da borda sem efeito');
  await button('Desfazer').click();assert.deepEqual(await mesh(),before,'desfazer deve restaurar a geometria exportada');
  await button('Refazer').click();assert.deepEqual(await mesh(),after);
  await page.getByRole('tab',{name:'Volume',exact:true}).click();
  const active=await saved();await checkbox('Ativar caixa neste eixo').uncheck();
  assert.equal(await page.getByRole('slider',{name:'Projeção lateral',exact:true}).isDisabled(),true);
  await checkbox('Ativar caixa neste eixo').check();assert.deepEqual(await saved(),active);
  await page.locator('.arch-settings summary').click();await checkbox('Recortar arcos de roda').uncheck();
  assert.equal(await page.getByRole('slider',{name:'Projeção lateral',exact:true}).isDisabled(),true);
  await button('Ativar recortes de roda').click();assert.deepEqual(await saved(),active);
  const final=await saved();await page.reload();await page.getByRole('heading',{name:'Seção 04',exact:true}).waitFor();assert.deepEqual(await saved(),final);
  assert.equal(await page.getByTestId('viewport').getAttribute('data-geometry-backend'),'worker');
  assert.deepEqual(errors,[]);console.log('Sliders nativos: projeção/crista/influência/borda alteram GLB; ativação, undo/redo e recuperação passaram.');
}finally{if(app){await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}await rm(dir,{recursive:true,force:true});}
