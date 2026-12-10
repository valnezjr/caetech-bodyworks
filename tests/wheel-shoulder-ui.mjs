import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createProject,serializeProject} from '../src/core/project.ts';
import {defaultWheelDesign,withWheelDesign} from '../src/core/wheel-design.ts';
let p=createProject();p.name='Validação · ombro alto e capô baixo';p.endCaps=undefined;p.floor=200;
p.sections=p.sections.map(s=>({...s,width:1800,roof:600,shoulder:500,roofRatio:.3,
 profileControls:s.profileControls.map(c=>({...c,dy:c.id==='widest'?300:0}))}));
const d=defaultWheelDesign(300,150);d.fender={...d.fender,enabled:true,construction:'separate',height:500};
p=withWheelDesign(withWheelDesign(p,'rear',{...d,enabled:false}),'front',d);
const text=serializeProject(p),server=await preview({preview:{host:'127.0.0.1',port:5225,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1050},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(text=>localStorage.setItem('bodyworks-recovery-v1',text),text);
 await page.goto('http://127.0.0.1:5225?editor=sections');await page.locator('.viewport canvas').waitFor();
 const ready=()=>expect(page.getByRole('button',{name:'Exportar GLB ↗',exact:true})).toBeEnabled({timeout:60000});await ready();
 assert.equal(await page.getByTestId('viewport').getAttribute('data-separate-parts'),'2');
 await page.getByRole('button',{name:'Reflexos',exact:true}).click();await mkdir('test-results',{recursive:true});
 await page.screenshot({path:'test-results/wheel-shoulder-3d.png'});
 await page.getByRole('button',{name:'Frente',exact:true}).click();await page.screenshot({path:'test-results/wheel-shoulder-front.png'});
 const event=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar GLB ↗',exact:true}).click();
 const bytes=await readFile(await(await event).path()),gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.ok(gltf.nodes.some(n=>n.name==='fender-front-1'));assert.ok(gltf.nodes.some(n=>n.name==='fender-front--1'));
 await page.reload();await ready();
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),JSON.parse(text));
 assert.deepEqual(errors,[]);console.log('Ombro alto: prévia, duas peças, GLB e recuperação passaram; capturas 3D e frontal gravadas.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
