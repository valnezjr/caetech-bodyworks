import {_electron as electron,expect} from '@playwright/test';
import {mkdtemp,readFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir=await mkdtemp(path.join(tmpdir(),'bodyworks-native-modeling-'));
let app;
try{
 app=await electron.launch({args:['.','--ozone-platform=headless','--headless',`--user-data-dir=${path.join(dir,'profile')}`],env:{...process.env,DISPLAY:'',WAYLAND_DISPLAY:''},timeout:30000});
 const page=await app.firstWindow(),errors=[];
 await page.setViewportSize({width:1600,height:1050});
 page.on('pageerror',error=>errors.push(error.message));
 const button=name=>page.getByRole('button',{name,exact:true}),tab=name=>page.getByRole('tab',{name,exact:true});
 const readGLB=async file=>{
   await expect.poll(()=>readFile(file).then(bytes=>bytes.toString('ascii',0,4)).catch(()=>''),{timeout:30000}).toBe('glTF');
   return readFile(file);
 };
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')));
 await page.getByRole('heading',{name:'Seção 04',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>typeof window.bodyworks?.confirmDiscard),'function');
 await app.evaluate(({dialog})=>{dialog.showMessageBox=async()=>({response:1});});
 await tab('Volumes').click();await button('Lateral').click();
 let lastMesh;
 for(const id of ['lmh','hatch-modern','suv-modern','sedan-modern','hatch-classic']){
   const before=await saved(),select=page.getByRole('combobox',{name:'Base inicial',exact:true});
   await select.selectOption(id);const name=`Base ${await select.locator('option:checked').textContent()}`;
   assert.deepEqual(await saved(),before);
   await button('Iniciar com esta base').click();
   await page.waitForFunction(name=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')??'null')?.name===name,name);
   const destination=path.join(dir,`${id}.glb`);
   await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
   await button('Exportar GLB ↗').click();await page.getByRole('status').filter({hasText:'GLB exportado'}).waitFor();
   const mesh=await readGLB(destination);
   if(id==='lmh'){
     await mkdir('test-results',{recursive:true});
     await tab('Seções').click();
     await button('Edição visual ligada').click();
     for(const name of ['Seções','Linhas de design'])await page.getByRole('checkbox',{name,exact:true}).uncheck();
     await button('Reflexos').click();
     for(const [view,suffix] of [['Lateral','side'],['3D','3d'],['Frente','front'],['Superior','top']]){
       await button(view).click();await page.screenshot({path:`test-results/lmh-${suffix}.png`});
     }
     await button('Lateral').click();
     await button('Edição visual desligada').click();
     await tab('Volumes').click();
   }
   assert.equal(mesh.toString('ascii',0,4),'glTF');if(lastMesh)assert.notDeepEqual(mesh,lastMesh,'a base precisa alterar a geometria exportada');lastMesh=mesh;
 }
 await tab('Meso').click();await tab('Linhas de design').click();
 await page.getByRole('group',{name:'Alvo de edição',exact:true}).getByRole('button',{name:'Beltline',exact:true}).click();
 const before=await saved();await page.getByTestId('canvas-point-0-5').click();
 const axis=await page.getByTestId('canvas-axis-0').boundingBox();
 await page.mouse.move(axis.x+axis.width/2,axis.y+axis.height/2);await page.mouse.down();await page.mouse.move(axis.x+axis.width/2-30,axis.y+axis.height/2,{steps:5});await page.mouse.up();
 const after=await saved();assert.ok(Math.abs(after.designBezier.shoulder.knots[5].axial.value)>10);
 const editedPath=path.join(dir,'edited.glb');
 await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},editedPath);
 await button('Exportar GLB ↗').click();await page.getByRole('status').filter({hasText:'GLB exportado'}).waitFor();
 assert.notDeepEqual(await readGLB(editedPath),lastMesh,'a junção precisa alterar a malha exportada');
 await button('Desfazer').click();assert.deepEqual(await saved(),before);
 await button('Refazer').click();assert.deepEqual(await saved(),after);
 const projectPath=path.join(dir,'edited.caebody');
 await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},projectPath);
 await button('Salvar projeto').click();await page.getByRole('status').filter({hasText:'Projeto salvo em arquivo.'}).waitFor();
 assert.deepEqual(JSON.parse(await readFile(projectPath,'utf8')),after);
 await button('Novo').click();
 await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},projectPath);
 await button('Abrir').click();await page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('bodyworks-recovery-v1')??'null')?.designBezier?.shoulder?.knots[5].axial);
 assert.deepEqual(await saved(),after);assert.deepEqual(errors,[]);assert.equal(await page.getByRole('alert').count(),0);
 console.log('Electron sem janela: cinco bases, incluindo LMH, alteram GLB, junção altera a malha, undo/redo e arquivos nativos passaram.');
}finally{
 if(app){await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
 await rm(dir,{recursive:true,force:true});
}
