import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHatchbackProject,serializeProject} from '../src/core/project.ts';
import {wheelDesign,withWheelDesign} from '../src/core/wheel-design.ts';
let project=createHatchbackProject();
for(const axle of ['front','rear']){const d=wheelDesign(project,axle);d.fender={...d.fender,enabled:true,construction:'separate',followBody:true};project=withWheelDesign(project,axle,d);}
const server=await preview({preview:{host:'127.0.0.1',port:5216,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1760,height:1100},acceptDownloads:true}),errors=[];
 await page.addInitScript(text=>{if(!localStorage.getItem('bodyworks-recovery-v1'))localStorage.setItem('bodyworks-recovery-v1',text);},serializeProject(project));page.on('pageerror',e=>errors.push(e.message));
 const button=name=>page.getByRole('button',{name,exact:true}),saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),ready=()=>expect(button('Exportar GLB ↗')).toBeEnabled({timeout:30000});
 const drag=async(locator,dx,dy,cancel=false)=>{await expect(locator).toBeVisible();const b=await locator.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+dx,b.y+b.height/2+dy,{steps:4});if(cancel)await page.keyboard.press('Escape');await page.mouse.up();};
 const download=async()=>{await ready();const event=page.waitForEvent('download');await button('Exportar GLB ↗').click();return readFile(await(await event).path());};
 const json=bytes=>JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 const positions=(bytes,name)=>{const g=json(bytes),node=g.nodes.find(n=>n.name===name),a=g.accessors[g.meshes[node.mesh].primitives[0].attributes.POSITION],v=g.bufferViews[a.bufferView],offset=20+bytes.readUInt32LE(12)+8+(v.byteOffset??0)+(a.byteOffset??0);return bytes.subarray(offset,offset+a.count*12);};
 await page.goto('http://127.0.0.1:5216?editor=sections');console.log('Página carregada');await ready();await page.getByRole('tab',{name:'Meso',exact:true}).click();await page.getByRole('tab',{name:'Arcos de roda',exact:true}).click();await button('Lateral').click();await page.getByRole('checkbox',{name:'Seções',exact:true}).uncheck();await page.getByRole('checkbox',{name:'Linhas de design',exact:true}).uncheck();
 console.log('Editor aberto');const initial=await download();await page.getByRole('checkbox',{name:'Guiar arraste por um eixo',exact:true}).uncheck();
 await drag(page.getByTestId('canvas-point-0-4'),0,-15);await ready();assert.ok((await saved()).wheelArches.axles.front.cutoutBezier,'abertura não foi editada no modelo');
 console.log('Abertura conferida');await page.getByRole('tab',{name:'Volume',exact:true}).click();await button('Contorno no modelo').click();
 // Orbitar não deve reconstruir as curvas nem alterar o estudo.
 await button('3D').click();await ready();
  const orbitState=await saved(),builds=await page.locator('.canvas-authoring').getAttribute('data-curve-builds');
 await page.evaluate(()=>{window.__orbitTasks=[];window.__orbitObserver=new PerformanceObserver(list=>window.__orbitTasks.push(...list.getEntries().map(e=>e.duration)));window.__orbitObserver.observe({type:'longtask'});});
 const fullResolution=await page.locator('.viewport canvas').evaluate(el=>el.width);
 const pointBefore=await page.getByTestId('canvas-point-0-1').getAttribute('cx');
 const viewport=await page.getByTestId('viewport').boundingBox(),ox=viewport.x+viewport.width*.7,oy=viewport.y+viewport.height*.8;
 await page.mouse.move(ox,oy);await page.mouse.down();
 assert.ok(await page.locator('.viewport canvas').evaluate(el=>el.width)<fullResolution,'órbita não reduziu raster');
 for(let i=1;i<=24;i++){await page.mouse.move(ox+i*3,oy-i);await page.evaluate(()=>new Promise(requestAnimationFrame));}
 await page.mouse.up();
 await page.waitForTimeout(180);
 assert.equal(await page.locator('.viewport canvas').evaluate(el=>el.width),fullResolution,'resolução não restaurada');
 const orbitTasks=await page.evaluate(()=>{window.__orbitObserver.disconnect();return window.__orbitTasks;});
 assert.equal(await page.locator('.canvas-authoring').getAttribute('data-curve-builds'),builds,'órbita reconstruiu curvas');
 assert.deepEqual(await saved(),orbitState,'órbita alterou autoria');
 assert.notEqual(await page.getByTestId('canvas-point-0-1').getAttribute('cx'),pointBefore,'câmera não girou');
 assert.ok(!orbitTasks.some(ms=>ms>150),`órbita bloqueou a interface: ${orbitTasks.join(', ')} ms`);
 console.log('Órbita sem editar: curvas preservadas; tarefas longas (ms):',orbitTasks);
 await button('Lateral').click();const before=await saved(),baseline=await download();
 await drag(page.getByTestId('canvas-point-0-1'),-12,0);await ready();const changed=await saved();assert.notDeepEqual(changed,before);assert.ok(changed.wheelArches.axles.front.fender.contourBezier);
 await button('Desfazer').click();assert.ok(JSON.stringify(await saved())===JSON.stringify(before),'Desfazer contorno alterou outras edições');await button('Refazer').click();assert.ok(JSON.stringify(await saved())===JSON.stringify(changed),'Refazer contorno divergiu');console.log('Contorno e histórico conferidos');
 await page.getByRole('checkbox',{name:'Ativar edição Bézier',exact:true}).check();await page.getByTestId('canvas-point-0-1').click();
 const beforeHandle=await saved();await drag(page.getByTestId('canvas-handle-0-1-outgoing'),8,5);await ready();assert.notDeepEqual(await saved(),beforeHandle);
 const cancelState=await saved();await drag(page.getByTestId('canvas-point-0-1'),-10,3,true);assert.ok(JSON.stringify(await saved())===JSON.stringify(cancelState),'Esc não restaurou o gesto');
 const edited=await download();assert.deepEqual(positions(edited,'Body'),positions(baseline,'Body'),'fender alterou body');assert.notDeepEqual(positions(edited,'fender-front-1'),positions(baseline,'fender-front-1'));
 console.log('Alças conferidas');await button('Perfil no modelo').click();await button('Plano YZ').click();await page.getByRole('combobox',{name:'Seção no modelo',exact:true}).selectOption('3');
 await drag(page.getByTestId('canvas-point-0-1'),-12,0);await ready();assert.ok((await saved()).wheelArches.axles.front.fender.sections[3].profileBezier,'perfil não foi editado no modelo');
 console.log('Perfil conferido');await button('Traseiro').click();await button('Contorno no modelo').click();await button('Plano XY').click();await drag(page.getByTestId('canvas-point-0-1'),-10,0);await ready();assert.ok((await saved()).wheelArches.axles.rear.fender.contourBezier,'eixo traseiro não foi editado');
 const state=await saved(),saving=page.waitForEvent('download');await button('Salvar projeto').click();const source=await readFile(await(await saving).path());await mkdir('test-results',{recursive:true});await writeFile('test-results/wheel-canvas.caebody',source);
 const choosing=page.waitForEvent('filechooser');await button('Abrir').click();await(await choosing).setFiles('test-results/wheel-canvas.caebody');await page.getByText('Projeto aberto. Parâmetros restaurados.',{exact:true}).waitFor();assert.deepEqual(await saved(),state);await page.reload();await ready();assert.deepEqual(await saved(),state);
 await page.getByRole('tab',{name:'Meso',exact:true}).click();await page.getByRole('tab',{name:'Arcos de roda',exact:true}).click();await page.getByRole('tab',{name:'Volume',exact:true}).click();await button('Contorno no modelo').click();await button('3D').click();await button('Reflexos').click();await page.screenshot({path:'test-results/wheel-canvas-3d.png'});
 await button('Perfil no modelo').click();await button('Plano YZ').click();await page.screenshot({path:'test-results/wheel-canvas-profile.png'});
 const final=await download();assert.notDeepEqual(positions(final,'Body'),positions(initial,'Body'),'abertura não alterou GLB');assert.equal(json(final).nodes.filter(n=>n.name?.startsWith('fender-')).length,4);assert.deepEqual(errors,[]);
 console.log('Rodas no canvas: abertura, contorno, perfil transversal, alças, dois eixos, Esc, undo/redo, arquivo, recuperação, body preservado e GLB passaram.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
