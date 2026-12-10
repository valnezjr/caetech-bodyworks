import {chromium} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHatchbackProject,serializeProject} from '../src/core/project.ts';
import {wheelDesign,withWheelDesign} from '../src/core/wheel-design.ts';
let project=createHatchbackProject();
for(const axle of ['front','rear']){const d=wheelDesign(project,axle);d.fender={...d.fender,construction:'separate',enabled:true,followBody:true};project=withWheelDesign(project,axle,d);}
const server=await preview({preview:{host:'127.0.0.1',port:5223,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(text=>localStorage.setItem('bodyworks-recovery-v1',text),serializeProject(project));
 await page.goto('http://127.0.0.1:5223?editor=sections');await page.locator('canvas').waitFor();
 await page.getByRole('button',{name:'Arcos de roda',exact:false}).first().click();await page.getByRole('tab',{name:'Volume',exact:true}).click();
 await page.getByRole('button',{name:'Abertura no modelo',exact:true}).click();
 const settled=()=>page.locator('.surface-updating').waitFor({state:'hidden',timeout:60000});await settled();
 const number=page.getByRole('spinbutton',{name:'Projeção lateral: valor',exact:true}),latencies=[];
 const profiler=await page.context().newCDPSession(page);await profiler.send('Profiler.enable');await profiler.send('Profiler.start');
 for(const value of [45,60,75,90,55]){const t=performance.now();await number.fill(String(value));await number.press('Enter');latencies.push(performance.now()-t);}
 const builds=await page.locator('.canvas-authoring').getAttribute('data-curve-builds');
 const t=performance.now();await settled();const settleMS=performance.now()-t;
 const {profile}=await profiler.send('Profiler.stop');await writeFile('/tmp/bodyworks-ui.cpuprofile',JSON.stringify(profile));
 assert.equal(await page.locator('.canvas-authoring').getAttribute('data-curve-builds'),builds,'o retorno do worker reconstruiu a curva da abertura');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).wheelArches.axles.front.fender.projection),55);
 // Uma edição durante o acabamento final precisa prevalecer sobre o job antigo.
 await number.fill('130');await number.press('Enter');await page.waitForTimeout(230);await number.fill('65');await number.press('Enter');await settled();
 assert.equal(await number.inputValue(),'65');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).wheelArches.axles.front.fender.projection),65);
 await page.getByRole('button',{name:'Contorno no modelo',exact:true}).click();await settled();
 assert.ok(await page.getByTestId('canvas-point-0-1').isVisible());
 await page.getByRole('button',{name:'3D',exact:true}).click();await page.waitForTimeout(500);await settled();
 const overlay=page.locator('.canvas-authoring'),generation=await overlay.getAttribute('data-geometry-generation'),worldBuilds=await overlay.getAttribute('data-curve-builds'),before=await overlay.locator('polyline').first().getAttribute('points'),box=await page.getByTestId('viewport').boundingBox();
 await page.mouse.move(box.x+box.width*.65,box.y+box.height*.78);await page.mouse.down();await page.mouse.move(box.x+box.width*.65+40,box.y+box.height*.78-35,{steps:25});await page.mouse.up();await page.waitForTimeout(200);
 assert.equal(await overlay.getAttribute('data-geometry-generation'),generation,'A órbita reconstruiu curvas do editor.');assert.equal(await overlay.getAttribute('data-curve-builds'),worldBuilds);assert.ok(await overlay.locator('polyline').first().getAttribute('points')!==before,'A projeção precisa acompanhar a câmera.');assert.deepEqual(errors,[]);
 await mkdir('test-results',{recursive:true});await writeFile('test-results/wheel-performance.json',JSON.stringify({inputMS:latencies,settleMS},null,2));
 console.log(JSON.stringify({inputMS:latencies,settleMS,latestStatePreserved:true,openingNotRebuilt:true}));
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
