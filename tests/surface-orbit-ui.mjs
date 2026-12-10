import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createLMHProject} from '../src/core/lmh-preset.ts';
import {createSurfaceLoop} from '../src/core/surface-loops.ts';
import {serializeProject} from '../src/core/project.ts';
const baseline=process.argv.includes('--baseline'),project=createLMHProject();
project.surfaceLoops=[createSurfaceLoop([[.31,0],[.33,.7],[.4,.7],[.42,0]],'window','Para-brisa','orbit-windshield',false,true)];
const server=await preview({preview:{host:'127.0.0.1',port:5231,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(text=>{localStorage.setItem('bodyworks-recovery-v1',text);window.__geometryJobs=0;const send=Worker.prototype.postMessage;Worker.prototype.postMessage=function(message,...rest){if(message?.project)window.__geometryJobs++;return send.call(this,message,...rest);};},serializeProject(project));
 console.log('Carregando o caso de órbita do para-brisa…');await page.goto('http://127.0.0.1:5231?editor=sections');const button=name=>page.getByRole('button',{name,exact:true});await expect(button('Exportar GLB ↗')).toBeEnabled({timeout:60000});
 await page.getByRole('tab',{name:'Micro',exact:true}).click();await page.getByRole('tab',{name:'Vidros e painéis',exact:true}).click();await page.getByRole('combobox',{name:'Contorno selecionado',exact:true}).selectOption('orbit-windshield');
 const viewport=page.getByTestId('viewport'),overlay=page.getByTestId('surface-overlay'),snapshot=()=>page.evaluate(()=>({project:localStorage.getItem('bodyworks-recovery-v1'),jobs:window.__geometryJobs}));
 const orbit=async()=>{const box=await viewport.boundingBox(),start=performance.now();await page.evaluate(()=>{window.__orbitTimes=[];window.__orbitActive=true;let last=performance.now();const tick=time=>{window.__orbitTimes.push(time-last);last=time;if(window.__orbitActive)requestAnimationFrame(tick);};requestAnimationFrame(tick);});
  for(const direction of [1,-1,1]){await page.mouse.move(box.x+box.width*.65,box.y+box.height*.78);await page.mouse.down();await page.mouse.move(box.x+box.width*.65+direction*190,box.y+box.height*.78-35,{steps:25});await page.mouse.up();}
  const times=await page.evaluate(()=>{window.__orbitActive=false;return window.__orbitTimes;});return {durationMS:performance.now()-start,frames:times.length,p95MS:times.slice().sort((a,b)=>a-b)[Math.floor(times.length*.95)]??0};
 };
 await button('Edição visual ligada').click();await button('3D').click();const disabled=await orbit();console.log('Órbita de referência concluída.');
 await button('3D').click();await button('Edição visual desligada').click();await expect(overlay).toBeVisible();
 const before=await snapshot(),generation=await overlay.getAttribute('data-geometry-generation'),worldBuilds=await overlay.getAttribute('data-geometry-builds'),pointsBefore=await overlay.locator('polyline').first().getAttribute('points'),enabled=await orbit();
 console.log('Órbita com editor concluída.');const after=await snapshot(),pointsAfter=await overlay.locator('polyline').first().getAttribute('points');assert.deepEqual(after,before,'Girar a câmera não deve alterar a autoria nem disparar jobs.');assert.notEqual(pointsAfter,pointsBefore,'O contorno precisa acompanhar a câmera.');
 if(!baseline){assert.ok(generation);assert.equal(await overlay.getAttribute('data-geometry-generation'),generation,'A órbita reconstruiu a geometria 3D do contorno.');assert.equal(await overlay.getAttribute('data-geometry-builds'),worldBuilds);await page.setViewportSize({width:1500,height:1000});await page.waitForTimeout(200);assert.equal(await overlay.getAttribute('data-geometry-generation'),generation,'Resize reconstruiu o contorno 3D.');}
 if(!baseline){const width=page.getByRole('spinbutton',{name:'Largura do contorno',exact:true});await width.fill('14');await width.press('Tab');await expect.poll(()=>overlay.getAttribute('data-geometry-generation')).not.toBe(generation);await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).surfaceLoops[0].width)).toBe(14);await page.locator('.surface-updating').waitFor({state:'hidden',timeout:60000});const editedGeneration=await overlay.getAttribute('data-geometry-generation'),edited=await snapshot();await orbit();assert.equal(await overlay.getAttribute('data-geometry-generation'),editedGeneration,'A órbita após editar reconstruiu o contorno.');assert.deepEqual(await snapshot(),edited);}
 if(!baseline){for(const name of ['Desenhar capô','Desenhar porta-malas']){await button(name).click();await expect(page.getByRole('checkbox',{name:'Simetria central',exact:true})).toBeChecked();await button('Cancelar desenho').click();}}
 await mkdir('test-results',{recursive:true});const result={baseline,disabled,enabled,worldBuilds,generation,jobs:after.jobs,errors};await writeFile(`test-results/surface-orbit-${baseline?'before':'after'}.json`,JSON.stringify(result,null,2));assert.deepEqual(errors,[]);
 console.log(JSON.stringify(result));
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
