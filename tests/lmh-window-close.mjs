import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const stage=process.argv[2]??'after';
const server=await createServer({server:{host:'127.0.0.1',port:5226,strictPort:true},plugins:[{name:'lmh-window-close',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!=='/__window-close')return next();res.setHeader('Content-Type','text/html');res.end('<html><body style="margin:0"><div id="view" style="width:1400px;height:850px"></div></body></html>');});}}]});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1400,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5226/__window-close');
 const result=await page.evaluate(async()=>{
  const {createBodyPreset}=await import('/src/core/body-presets.ts'),{buildMesh,validateMesh}=await import('/src/core/geometry.ts'),{BodyScene,bufferGeometry,exportGLB}=await import('/src/ui/scene.ts');
  const p=createBodyPreset('lmh'),mesh=buildMesh(p),scene=new BodyScene(document.querySelector('#view'),()=>{});
  scene.update(p,mesh,p.sections[0].id,'reflection',false,false,false,'roof-center');
  scene.controls.minDistance=.2;scene.camera.position.set(-.15,1.2,-2.4);scene.controls.target.set(0,.79,-.43);scene.controls.update();scene.render();window.qaScene=scene;
  const geometry=bufferGeometry(mesh,true),normal=geometry.getAttribute('normal');
  let finite=true;for(let i=0;i<normal.count;i++)finite&&=Number.isFinite(normal.getX(i))&&Number.isFinite(normal.getY(i))&&Number.isFinite(normal.getZ(i));
  geometry.dispose();const glb=new Uint8Array(await exportGLB(p));
  return {issues:validateMesh(mesh),hasGlass:mesh.regions.some(r=>r===4),finite,glb:new TextDecoder().decode(glb.slice(0,4))};
 });
 assert.deepEqual(result.issues,[]);assert.equal(result.hasGlass,true);assert.equal(result.finite,true);assert.equal(result.glb,'glTF');await mkdir('test-results',{recursive:true});
 await page.screenshot({path:`test-results/lmh-window-${stage}-side.png`});
 await page.evaluate(()=>{const s=window.qaScene;s.camera.position.set(-1.15,1.45,-2.0);s.controls.target.set(-.05,.8,-.42);s.controls.update();s.render();});
 await page.screenshot({path:`test-results/lmh-window-${stage}-3d.png`});
 await page.evaluate(()=>{const s=window.qaScene;s.setView('perspective');s.controls.target.set(0,.6,0);s.controls.update();s.render();});
 await page.screenshot({path:'test-results/lmh-corrected-3d.png'});
 await page.evaluate(()=>{window.qaScene.setView('side');window.qaScene.render();});
 await page.screenshot({path:'test-results/lmh-corrected-side.png'});
 await page.evaluate(()=>{window.qaScene.setView('top');window.qaScene.render();});
 await page.screenshot({path:'test-results/lmh-corrected-top.png'});assert.deepEqual(errors,[]);
 console.log('LMH: vidro e vedação em close, malha válida, sem erros de renderização.');
}finally{await browser?.close();await server.close();}
