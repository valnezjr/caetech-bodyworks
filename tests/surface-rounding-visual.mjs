import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const project=JSON.parse(await readFile(new URL('./fixtures/panel-rounded-windows.caebody',import.meta.url),'utf8'));
for(const loop of project.surfaceLoops)loop.cornerRadii=loop.contour.knots.slice(0,-1).map(()=>loop.kind==='window'?loop.width*2:24);
const server=await preview({preview:{host:'127.0.0.1',port:5229,strictPort:true}});let browser,page;
try{
 browser=await chromium.launch({headless:true});page=await browser.newPage({viewport:{width:1700,height:1100},acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(text=>localStorage.setItem('bodyworks-recovery-v1',text),JSON.stringify(project));await page.goto('http://127.0.0.1:5229?editor=sections');
 console.log('Carregando o caso de recortes arredondados…');
 const button=name=>page.getByRole('button',{name,exact:true});await expect(button('Exportar GLB ↗')).toBeEnabled({timeout:60000});
 console.log('Malha pronta; conferindo o close.');
 await page.getByRole('tab',{name:'Micro',exact:true}).click();await page.getByRole('tab',{name:'Vidros e painéis',exact:true}).click();
 await page.getByRole('combobox',{name:'Contorno selecionado',exact:true}).selectOption(project.surfaceLoops.find(l=>l.kind==='window').id);
 await button('Lateral').click();await button('Edição visual ligada').click();await button('Reflexos').click();
 const viewport=page.getByTestId('viewport'),box=await viewport.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,-600);await page.waitForTimeout(250);
 await mkdir('test-results',{recursive:true});await viewport.screenshot({path:'test-results/surface-rounded-close.png'});
 console.log('Close salvo; calculando o GLB.');
 const download=page.waitForEvent('download',{timeout:90000});await button('Exportar GLB ↗').click();const bytes=await readFile(await(await download).path()),gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.equal(gltf.nodes.filter(n=>n.name?.startsWith('panel-')).length,2);assert.ok(gltf.materials.some(m=>m.name==='Windows'));assert.deepEqual(errors,[]);
 console.log('Close de cantos e vedação, dois painéis e materiais no GLB: passaram.');
}catch(error){if(page){console.log(await page.locator('.geometry-report').textContent());console.log(await page.getByRole('alert').allTextContents());await page.screenshot({path:'test-results/surface-rounded-close-failed.png'});}throw error;}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
