import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHatchbackProject,serializeProject} from '../src/core/project.ts';
import {autoSideWindows} from '../src/core/auto-windows.ts';
const p=createHatchbackProject();p.sections[3].profileControls.find(c=>c.id==='widest').dz=35;p.sections[4].profileControls.find(c=>c.id==='widest').dz=-20;p.sideWindows=autoSideWindows(p);
const server=await preview({preview:{host:'127.0.0.1',port:5212,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1080},acceptDownloads:true}),errors=[];
 await page.addInitScript(text=>{if(!localStorage.getItem('bodyworks-recovery-v1'))localStorage.setItem('bodyworks-recovery-v1',text);},serializeProject(p));page.on('pageerror',e=>errors.push(e.message));
 const button=name=>page.getByRole('button',{name,exact:true}),saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),ready=()=>expect(button('Exportar GLB ↗')).toBeEnabled({timeout:30000});
 const download=async()=>{await ready();const event=page.waitForEvent('download');await button('Exportar GLB ↗').click();return readFile(await(await event).path());};
 await page.goto('http://127.0.0.1:5212?editor=sections');await page.locator('canvas').waitFor();await ready();await button('Edição visual ligada').click();await button('3D').click();await button('Reflexos').click();
 await page.getByRole('checkbox',{name:'Linhas de design',exact:true}).uncheck();await page.getByRole('checkbox',{name:'Seções',exact:true}).uncheck();await page.locator('canvas').hover();await page.mouse.wheel(0,-450);await page.waitForTimeout(200);
 await mkdir('test-results',{recursive:true});await page.screenshot({path:'test-results/refine-before.png'});const before=await saved(),oldMesh=await download();
 await button('Refinar carroceria').click();await expect(page.getByRole('status').filter({hasText:'Refinando carroceria…'})).toBeVisible();
 await expect.poll(async()=>!!(await saved()).refinement,{timeout:30000}).toBe(true);await ready();
 const refined=await saved();assert.deepEqual(refined.sections,before.sections);assert.equal(refined.sideWindows.glassColor,before.sideWindows.glassColor);await page.screenshot({path:'test-results/refine-after.png'});
 const newMesh=await download();assert.notDeepEqual(newMesh,oldMesh);await button('Desfazer').click();await ready();assert.deepEqual(await saved(),before);await button('Refazer').click();await ready();assert.deepEqual(await saved(),refined);
 const saving=page.waitForEvent('download');await button('Salvar projeto').click();assert.deepEqual(JSON.parse(await readFile(await(await saving).path(),'utf8')),refined);
 await page.reload();await page.locator('canvas').waitFor();await ready();assert.deepEqual(await saved(),refined);assert.deepEqual(errors,[]);
 console.log('Refinar: worker/feedback, mudança real no GLB, pontos preservados, undo/redo, arquivo e recuperação passaram.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
