import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createProject,createHatchbackProject,serializeProject} from '../src/core/project.ts';
import {bodyPresets,createBodyPreset} from '../src/core/body-presets.ts';
const server=await preview({preview:{host:'127.0.0.1',port:5204,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1080}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));const button=name=>page.getByRole('button',{name,exact:true}),tab=name=>page.getByRole('tab',{name,exact:true}),saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')));
 const ready=()=>expect(button('Exportar GLB ↗')).toBeEnabled({timeout:20000});
 await page.goto('http://127.0.0.1:5204?editor=sections');await page.locator('canvas').waitFor();
 const fixtures=[['basic',createProject()],['hatch',createHatchbackProject()],...bodyPresets.map(b=>[b.id,createBodyPreset(b.id)])];
 await mkdir('test-results',{recursive:true});
 for(const [id,p] of fixtures){
   await page.evaluate(text=>localStorage.setItem('bodyworks-recovery-v1',text),serializeProject(p));await page.reload();await page.locator('canvas').waitFor();
   await tab('Micro').click();await tab('Vidros e painéis').click();await page.getByText('Janelas laterais paramétricas anteriores',{exact:true}).click();await button('Gerar janelas laterais').click();await ready();
   const generated=(await saved()).sideWindows;assert.ok(generated.contours['0'].knots.length>5);assert.equal(generated.flatness,1);
   assert.equal(await page.locator('.inspector input[type=range]:visible').count(),0);
   await button('Edição visual ligada').click();await button('3D').click();await page.screenshot({path:`test-results/auto-windows-${id}.png`});
 }
 await button('Edição visual desligada').click();await button('Lateral').click();
 const generated=(await saved()).sideWindows;
 await page.getByTestId('canvas-point-0-1').click();const axis=await page.getByTestId('canvas-axis-0').boundingBox();
 await page.mouse.move(axis.x+axis.width/2,axis.y+axis.height/2);await page.mouse.down();await page.mouse.move(axis.x+axis.width/2+4,axis.y+axis.height/2,{steps:3});await page.mouse.up();
 const edited=(await saved()).sideWindows;assert.notDeepEqual(edited.contours,generated.contours);
 await button('Ajustar automaticamente à cabine').click();await ready();assert.deepEqual((await saved()).sideWindows,generated);
 await button('Desfazer').click();assert.deepEqual((await saved()).sideWindows,edited);await button('Refazer').click();
 await page.getByRole('combobox',{name:'Divisão lateral',exact:true}).selectOption('1');await ready();assert.equal((await saved()).sideWindows.count,1);assert.equal(Object.keys((await saved()).sideWindows.contours).length,1);
 const state=await saved();await page.reload();await page.locator('canvas').waitFor();await ready();assert.deepEqual(await saved(),state);
 assert.deepEqual(errors,[]);console.log('Auto: seis cabines em um clique, painel compacto, retoque, reajuste, histórico, janela única e recuperação passaram.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
