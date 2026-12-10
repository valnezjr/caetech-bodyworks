import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProject,serializeProject} from '../src/core/project.ts';
const project=createProject();project.name='Estudo preservado durante falha';const text=serializeProject(project);
const server=await preview({preview:{host:'127.0.0.1',port:5224,strictPort:true}});let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const failure of ['timeout','error']){
  const page=await browser.newPage({viewport:{width:1480,height:940},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  await page.addInitScript(({text,failure})=>{
   localStorage.setItem('bodyworks-recovery-v1',text);const Native=window.Worker;window.__stall=true;window.__terminated=0;
   window.Worker=function(url,options){
    if(!window.__stall)return new Native(url,options);
    return {onmessage:null,onerror:null,onmessageerror:null,postMessage(message){if(failure==='error')setTimeout(()=>this.onmessage?.({data:{id:message.id,error:'Falha de geração reproduzida.'}}),0);},terminate(){window.__terminated++;}};
   };
  },{text,failure});
  await page.goto('http://127.0.0.1:5224?editor=sections');await page.getByRole('heading',{name:'Seção 04',exact:true}).waitFor();
  if(failure==='timeout'){await expect(page.locator('.surface-updating')).toBeVisible();await page.clock.fastForward(61000);}
  await expect(page.getByRole('alert').filter({hasText:failure==='timeout'?'tempo limite':'Falha de geração reproduzida'})).toBeVisible();
  await expect(page.locator('.surface-updating')).toBeHidden();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),JSON.parse(text));
  await expect(page.getByRole('button',{name:'Salvar projeto',exact:true})).toBeEnabled();
  assert.ok(await page.evaluate(()=>window.__terminated>0));
  await page.evaluate(()=>window.__stall=false);await page.getByRole('button',{name:'Tentar novamente',exact:true}).click();
  await expect(page.locator('.viewport canvas')).toBeVisible({timeout:30000});await expect(page.locator('.surface-updating')).toBeHidden({timeout:30000});
  await expect(page.getByRole('alert')).toHaveCount(0);assert.deepEqual(errors,[]);await page.close();
 }
 // Falhas dos jobs explícitos também precisam liberar os comandos do editor.
 for(const operation of ['Refinar carroceria','Exportar GLB ↗'])for(const failure of ['timeout','messageerror']){
  const page=await browser.newPage({viewport:{width:1480,height:940}});
  await page.addInitScript(text=>localStorage.setItem('bodyworks-recovery-v1',text),text);
  await page.goto('http://127.0.0.1:5224?editor=sections');
  await expect(page.locator('.surface-updating')).toBeHidden({timeout:30000});
  await page.clock.install();
  await page.evaluate(failure=>{
   window.__terminated=0;
   window.Worker=function(){return {onmessage:null,onerror:null,onmessageerror:null,
    postMessage(){if(failure==='messageerror')setTimeout(()=>this.onmessageerror?.(),0);},
    terminate(){window.__terminated++;}};};
  },failure);
  await page.getByRole('button',{name:operation,exact:true}).click();
  await page.clock.runFor(100);
  if(failure==='timeout'){
   await expect(page.locator('.surface-updating')).toBeVisible();
   await page.clock.fastForward(61000);
  }
  await expect(page.getByRole('alert').filter({hasText:failure==='timeout'?'tempo limite':'receber o resultado'})).toBeVisible();
  await expect(page.locator('.surface-updating')).toBeHidden();
  await expect(page.getByRole('button',{name:'Salvar projeto',exact:true})).toBeEnabled();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),JSON.parse(text));
  assert.equal(await page.evaluate(()=>window.__terminated),1);
  await page.close();
 }
 const recovery=await readFile(new URL('./fixtures/window-loading.caebody',import.meta.url),'utf8');
 const real=await browser.newPage({viewport:{width:1480,height:940}}),realErrors=[];real.on('pageerror',e=>realErrors.push(e.message));
 await real.addInitScript(text=>localStorage.setItem('bodyworks-recovery-v1',text),recovery);
 await real.goto('http://127.0.0.1:5224');await real.getByRole('heading',{name:'Seção 04',exact:true}).waitFor();
 await expect(real.locator('.viewport canvas')).toBeVisible({timeout:90000});await expect(real.locator('.surface-updating')).toBeHidden({timeout:90000});
 await expect(real.getByRole('alert')).toHaveCount(0);assert.deepEqual(realErrors,[]);await real.close();
 console.log('Carregamento: inicialização assíncrona, timeout, erro de geração, preservação do estudo e nova tentativa passaram.');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
