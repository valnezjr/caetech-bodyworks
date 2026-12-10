import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createProject,serializeProject} from '../src/core/project.ts';
import {surfacePoint} from '../src/core/surface-loops.ts';
const initial=createProject();if(process.argv.includes('--refined'))initial.refinement={version:1};
const server=await preview({preview:{host:'127.0.0.1',port:5227,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1700,height:1100},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(text=>{if(!localStorage.getItem('bodyworks-recovery-v1'))localStorage.setItem('bodyworks-recovery-v1',text);},serializeProject(initial));await page.goto('http://127.0.0.1:5227?editor=sections');
 const button=name=>page.getByRole('button',{name,exact:true}),tab=name=>page.getByRole('tab',{name,exact:true}),saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')));
 const projected=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))),ready=async()=>{await expect(button('Exportar GLB ↗')).toBeEnabled({timeout:60000});await expect(page.getByTestId('viewport')).toHaveAttribute('data-mesh-current','true',{timeout:60000});await projected();};await ready();await tab('Micro').click();await tab('Vidros e painéis').click();
 const clickPoints=async(points,view)=>{
  await button(view==='side'?'Lateral':'Superior').click();const box=await page.getByTestId('viewport').boundingBox(),p=await saved(),half=Math.max(p.length/1000*.66,2.5,view==='top'?1.3*box.width/box.height:0);
  for(let i=0;i<points.length;i++){const q=surfacePoint(p,points[i]),x=box.x+box.width/2+q[0]/1000/half*box.width/2,y=box.y+box.height/2+(view==='top'?q[2]/1000:.7-q[1]/1000)/half*box.width/2;await page.mouse.click(x,y);await expect(page.getByTestId(`surface-point-${i}`)).toHaveCount(1);}
 };
 await button('Desenhar janela lateral').click();await clickPoints([[.41,1.2],[.59,1.2],[.59,1.8],[.41,1.8]],'side');await page.keyboard.press('Enter');await ready();
 let p=await saved();assert.equal(p.surfaceLoops.length,1);assert.equal(p.surfaceLoops[0].kind,'window');assert.equal(p.surfaceLoops[0].mirror,true);assert.deepEqual(p.surfaceLoops[0].cornerRadii,[18,18,18,18]);
 await page.getByRole('spinbutton',{name:'Raio dos cantos selecionados',exact:true}).fill('30');await button('Aplicar raio aos cantos').click();await ready();const uniform=await saved();assert.deepEqual(uniform.surfaceLoops[0].cornerRadii,[30,30,30,30]);
 await button('Limpar seleção de cantos').click();await page.getByRole('checkbox',{name:'Canto 1',exact:true}).check();await page.getByRole('checkbox',{name:'Canto 3',exact:true}).check();
 await page.getByRole('spinbutton',{name:'Raio dos cantos selecionados',exact:true}).fill('45');await button('Aplicar raio aos cantos').click();await ready();p=await saved();assert.deepEqual(p.surfaceLoops[0].cornerRadii,[45,30,45,30]);
 await button('Desfazer').click();await ready();assert.deepEqual(await saved(),uniform);await button('Refazer').click();await ready();p=await saved();const beforePoint=structuredClone(p);
 await button('Limpar seleção de cantos').click();await page.getByRole('checkbox',{name:'Canto 2',exact:true}).check();await button('Inserir ponto após o canto').click();await ready();assert.equal((await saved()).surfaceLoops[0].contour.knots.length,6);
 await button('Excluir pontos selecionados').click();await ready();assert.deepEqual(await saved(),beforePoint);p=await saved();const glass=structuredClone(p);
 await button('Desenhar porta').click();await clickPoints([[.35,1.05],[.65,1.05],[.65,4.1],[.35,4.1]],'side');await button('Fechar contorno').click();await ready();
 p=await saved();assert.equal(p.surfaceLoops.length,2);assert.equal(await page.getByTestId('viewport').getAttribute('data-separate-parts'),'2');
 await button('Desfazer').click();await ready();assert.deepEqual(await saved(),glass);await button('Refazer').click();await ready();assert.equal((await saved()).surfaceLoops.length,2);
 await button('Desenhar para-brisa').click();await clickPoints([[.29,0],[.29,.7],[.4,.7],[.4,0]],'top');await expect(page.getByTestId('surface-mirror-preview')).toHaveCount(1);await page.keyboard.press('Enter');await ready();
 let complete=await saved();assert.equal(complete.surfaceLoops.length,3);assert.equal(complete.surfaceLoops[2].mirror,false);assert.equal(complete.surfaceLoops[2].centerSymmetry,true);
 await page.getByRole('combobox',{name:'Contorno selecionado',exact:true}).selectOption(complete.surfaceLoops[2].id);await button('Superior').click();await projected();
 const halfPoint=await page.getByTestId('surface-point-1').boundingBox();
 await page.mouse.move(halfPoint.x+halfPoint.width/2,halfPoint.y+halfPoint.height/2);await page.mouse.down();await page.mouse.move(halfPoint.x+halfPoint.width/2+5,halfPoint.y+halfPoint.height/2+8,{steps:3});await page.mouse.up();await ready();
 const editedWindshield=await saved();assert.equal(editedWindshield.surfaceLoops[2].centerSymmetry,true);assert.notDeepEqual(editedWindshield.surfaceLoops[2].contour,complete.surfaceLoops[2].contour);complete=editedWindshield;
 await page.getByRole('combobox',{name:'Contorno selecionado',exact:true}).selectOption(complete.surfaceLoops[0].id);await button('Lateral').click();await projected();
 const target=await page.getByTestId('surface-point-0').boundingBox(),beforeEdit=structuredClone(complete);
 await page.mouse.move(target.x+target.width/2,target.y+target.height/2);await page.mouse.down();await page.mouse.move(target.x+target.width/2+14,target.y+target.height/2+7,{steps:4});await page.mouse.up();await ready();
 complete=await saved();assert.notDeepEqual(complete.surfaceLoops[0].contour,beforeEdit.surfaceLoops[0].contour);
 await button('Desfazer').click();await ready();assert.deepEqual(await saved(),beforeEdit);await button('Refazer').click();await ready();assert.deepEqual(await saved(),complete);
 // Cancelar um desenho incompleto não entra no arquivo nem no histórico.
 await button('Desenhar painel livre').click();await clickPoints([[.74,2.2],[.82,2.2]],'side');await page.keyboard.press('Escape');assert.deepEqual(await saved(),complete);
 const download=page.waitForEvent('download');await button('Exportar GLB ↗').click();const bytes=await readFile(await(await download).path()),gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.equal(gltf.nodes.filter(n=>n.name?.startsWith('panel-')).length,2);assert.ok(gltf.materials.some(m=>m.name==='Windows'));
 const saving=page.waitForEvent('download');await button('Salvar projeto').click();assert.deepEqual(JSON.parse(await readFile(await(await saving).path(),'utf8')),complete);
 await page.reload();await ready();assert.deepEqual(await saved(),complete);
 await mkdir('test-results',{recursive:true});await tab('Micro').click();await tab('Vidros e painéis').click();
 await page.getByRole('combobox',{name:'Contorno selecionado',exact:true}).selectOption(complete.surfaceLoops[1].id);await button('3D').click();
 const visible=page.getByRole('checkbox',{name:'Mostrar painel separado',exact:true});await visible.uncheck();await ready();assert.equal(await page.getByTestId('viewport').getAttribute('data-separate-parts'),'0');
 await page.screenshot({path:'test-results/surface-panel-hidden.png'});await visible.check();await ready();assert.equal(await page.getByTestId('viewport').getAttribute('data-separate-parts'),'2');
 await button('Edição visual ligada').click();await button('Reflexos').click();await page.screenshot({path:'test-results/surface-cuts-3d.png'});assert.deepEqual(errors,[]);
 if(!process.argv.includes('--basic')){
 const reproduction=await readFile(new URL('./fixtures/panel-door-cut.caebody',import.meta.url),'utf8');
 await page.evaluate(text=>localStorage.setItem('bodyworks-recovery-v1',text),reproduction);await page.reload();await ready();
 await tab('Micro').click();await tab('Vidros e painéis').click();
 await page.getByRole('combobox',{name:'Contorno selecionado',exact:true}).selectOption(JSON.parse(reproduction).surfaceLoops[0].id);await button('3D').click();
 await button('Edição visual ligada').click();await button('Reflexos').click();
 assert.equal(await page.getByTestId('viewport').getAttribute('data-separate-parts'),'2');
 await page.screenshot({path:'test-results/panel-door-regression.png'});assert.deepEqual(errors,[]);
 await button('Editar cantos das janelas anteriores').click();await ready();
 const converted=await saved();assert.equal(converted.sideWindows.enabled,false);assert.ok(converted.surfaceLoops.filter(l=>l.kind==='window').every(l=>l.cornerRadii?.length===l.contour.knots.length-1));
 await page.screenshot({path:'test-results/surface-rounded-legacy.png'});
 }
 console.log('Desenho por pontos: janela, porta com vidro, para-brisa contínuo, cancelamento, histórico, GLB, arquivo e recuperação passaram.');
 }catch(error){const failed=browser?.contexts()[0]?.pages()[0];if(failed){await mkdir('test-results',{recursive:true});await writeFile('test-results/surface-failed-project.json',await failed.evaluate(()=>localStorage.getItem('bodyworks-recovery-v1'))??'');console.log((await failed.locator('body').innerText()).split('\n').filter(s=>/malha|erro|inválid|degenera|limite|processamento/i.test(s)).join('\n'));await failed.screenshot({path:'test-results/surface-failed.png'});}throw error;}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
