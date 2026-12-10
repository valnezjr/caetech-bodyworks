import {chromium} from '@playwright/test';
import {preview} from 'vite';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:5196,strictPort:true}});let browser;
try{
  browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1050},acceptDownloads:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const button=name=>page.getByRole('button',{name,exact:true});
  const download=async()=>{await button('Exportar GLB ↗').waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Exportar GLB')&&!b.disabled));const event=page.waitForEvent('download');await button('Exportar GLB ↗').click();return await readFile(await(await event).path());};
  const json=bytes=>JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  const bodyPositions=bytes=>{const gltf=json(bytes),node=gltf.nodes.find(n=>n.name==='Body'),accessor=gltf.accessors[gltf.meshes[node.mesh].primitives[0].attributes.POSITION],view=gltf.bufferViews[accessor.bufferView],offset=20+bytes.readUInt32LE(12)+8+(view.byteOffset??0)+(accessor.byteOffset??0);return bytes.subarray(offset,offset+accessor.count*12);};
  await page.goto('http://127.0.0.1:5196?editor=sections');await page.locator('canvas').waitFor();const before=await download();
  await page.getByRole('button',{name:'Arcos de roda',exact:false}).first().click();await page.getByRole('tab',{name:'Volume',exact:true}).click();await button('Criar alargador separado').click();
  assert.equal(await page.getByRole('combobox',{name:'Construção do para-lama',exact:true}).inputValue(),'separate');
  const after=await download(),nodes=json(after).nodes.map(n=>n.name);
  assert.ok(nodes.includes('fender-front-1')&&nodes.includes('fender-front--1'),'GLB deve conter duas peças nomeadas');assert.deepEqual(bodyPositions(after),bodyPositions(before),'o body exportado mudou');
  await mkdir('test-results',{recursive:true});await writeFile('test-results/separate-fenders.glb',after);
  assert.equal(await page.getByTestId('viewport').getAttribute('data-separate-parts'),'2');
  await button('Desfazer').click();assert.equal(await page.getByRole('combobox',{name:'Construção do para-lama',exact:true}).inputValue(),'surface');
  await button('Refazer').click();assert.equal(await page.getByRole('combobox',{name:'Construção do para-lama',exact:true}).inputValue(),'separate');
  await page.reload();await page.locator('canvas').waitFor();const recovered=await download();assert.ok(json(recovered).nodes.some(n=>n.name==='fender-front-1'));
  await page.getByRole('button',{name:'Arcos de roda',exact:false}).first().click();await page.getByRole('tab',{name:'Volume',exact:true}).click();
  for(const name of ['Seções','Linhas de design','Rodas de referência'])await page.getByRole('checkbox',{name,exact:true}).uncheck();
  await page.getByRole('button',{name:'3D',exact:true}).click();await button('Reflexos').click();await mkdir('test-results',{recursive:true});await page.screenshot({path:'test-results/separate-fenders.png'});
  await button('Lateral').click();const box=await page.getByTestId('viewport').boundingBox();await page.mouse.move(box.x+box.width*.3,box.y+box.height*.6);await page.mouse.wheel(0,-400);await page.screenshot({path:'test-results/separate-fenders-side.png'});
  for(const preset of ['Esportivo','Box']){
    await page.getByRole('combobox',{name:'Construção do para-lama',exact:true}).selectOption('surface');
    await button(preset).click();assert.equal(await page.getByRole('combobox',{name:'Construção do para-lama',exact:true}).inputValue(),'separate',`${preset} voltou à deformação legada`);
    const exported=await download();assert.deepEqual(bodyPositions(exported),bodyPositions(before),`${preset} deformou o Body`);
    await button('3D').click();await page.screenshot({path:`test-results/separate-${preset}.png`});
    await button('Lateral').click();await page.screenshot({path:`test-results/separate-${preset}-side.png`});
  }
  assert.deepEqual(errors,[]);console.log('Alargadores separados: interface, body intacto no GLB, objetos próprios, undo/redo e recuperação passaram.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
