import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHatchbackProject,serializeProject} from '../src/core/project.ts';
import {autoSideWindows} from '../src/core/auto-windows.ts';
const project=createHatchbackProject();project.sideWindows=autoSideWindows(project);
const server=await preview({preview:{host:'127.0.0.1',port:5214,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1080},acceptDownloads:true}),errors=[];
 await page.addInitScript(text=>localStorage.setItem('bodyworks-recovery-v1',text),serializeProject(project));page.on('pageerror',e=>errors.push(e.message));
 const button=name=>page.getByRole('button',{name,exact:true});await page.goto('http://127.0.0.1:5214?editor=sections');await page.locator('canvas').waitFor();await expect(button('Exportar GLB ↗')).toBeEnabled({timeout:30000});
 await button('Edição visual ligada').click();await page.getByRole('checkbox',{name:'Linhas de design',exact:true}).uncheck();await page.getByRole('checkbox',{name:'Seções',exact:true}).uncheck();await button('3D').click();await button('Reflexos').click();
 await page.locator('canvas').hover();await page.mouse.wheel(0,-650);await page.waitForTimeout(200);
 const box=await page.locator('canvas').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down({button:'right'});await page.mouse.move(box.x+box.width/2-130,box.y+box.height/2+80,{steps:6});await page.mouse.up({button:'right'});await page.mouse.wheel(0,-600);await page.waitForTimeout(200);await mkdir('test-results',{recursive:true});await page.screenshot({path:'test-results/window-seal-3d.png'});
 await button('Lateral').click();await page.screenshot({path:'test-results/window-seal-side.png'});
 const event=page.waitForEvent('download');await button('Exportar GLB ↗').click();const bytes=await readFile(await(await event).path()),gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString()),trim=gltf.materials.find(m=>m.name==='Window_Trim');
 assert.ok(trim.pbrMetallicRoughness.roughnessFactor>=.8);assert.equal(trim.pbrMetallicRoughness.metallicFactor,0);assert.equal(trim.alphaMode??'OPAQUE','OPAQUE');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),project);assert.deepEqual(errors,[]);
 console.log('Vedação: acabamento 3D/lateral, material fosco no GLB, projeto e vidro preservados passaram.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
