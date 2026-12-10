import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const before=JSON.parse(await readFile(new URL('./fixtures/lmh-cockpit-before.caebody',import.meta.url),'utf8'));
const server=await createServer({server:{host:'127.0.0.1',port:5238,strictPort:true},plugins:[{name:'cockpit-qa',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url!=='/__cockpit')return next();res.setHeader('Content-Type','text/html');res.end('<body style="margin:0"><div id="view" style="width:1400px;height:850px"></div>');});}}]});let browser;
try{
 await server.listen();browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1400,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:5238/__cockpit');await mkdir('test-results',{recursive:true});
 const results=[];
 for(const variant of (process.argv[2]?[process.argv[2]]:['before','rounding','organic','refined','after'])){
  const result=await page.evaluate(async({before,variant})=>{
   const {parseProject}=await import('/src/core/project.ts'),{createLMHProject}=await import('/src/core/lmh-preset.ts'),{changeStyle,stylePresets}=await import('/src/core/visual-language.ts'),{refineBody}=await import('/src/core/refine-body.ts'),{buildMesh,validateMesh}=await import('/src/core/geometry.ts'),{surfacePoint}=await import('/src/core/surface-loops.ts'),{BodyScene}=await import('/src/ui/scene.ts');
   const original=parseProject(before);let p=structuredClone(original),refineError=null;
   if(variant==='rounding')p=changeStyle(p,p.surfaceLoops.map(loop=>({kind:'cut',id:loop.id})),{cornerRadius:90});
   if(variant==='organic')p=changeStyle(p,[{kind:'region',region:'cabin'}],stylePresets.organic.settings);
   if(variant==='refined')try{p=refineBody(p).project;}catch(e){refineError=e.message;}
   if(variant==='after')p=createLMHProject();
   const mesh=buildMesh(p),scene=window.qaScene??=new BodyScene(document.querySelector('#view'),()=>{});scene.update(p,mesh,p.sections[0].id,'reflection',false,false,false,'roof-center');scene.controls.minDistance=.2;scene.camera.position.set(-1.65,1.65,-2.5);scene.controls.target.set(-.25,.82,0);scene.controls.update();scene.render();
   let maxSurfaceDelta=0;for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){const uv=[.27+i*.3/20,j*2/20],a=surfacePoint(original,uv),b=surfacePoint(p,uv);maxSurfaceDelta=Math.max(maxSurfaceDelta,Math.hypot(...a.map((v,k)=>v-b[k])));}
   return {variant,issues:validateMesh(mesh),maxSurfaceDelta,refineError};
  },{before,variant});
  await page.screenshot({path:`test-results/lmh-cockpit-${variant}.png`});
  if(variant==='after'){
   for(const view of ['perspective','side','front','top']){await page.evaluate(view=>{window.qaScene.setView(view);window.qaScene.render();},view);await page.screenshot({path:`test-results/lmh-cockpit-after-${view}.png`});}
  }assert.deepEqual(result.issues,[],variant);if(variant==='after')assert.ok(result.maxSurfaceDelta>100,'correção do volume precisa superar o alcance dos tratamentos anteriores');results.push(result);console.log(JSON.stringify(result));
 }
 if(!process.argv[2])assert.equal(results.find(r=>r.variant==='rounding').maxSurfaceDelta,0,'raios dos recortes não alteram a chapa');if(!process.argv[2])assert.ok(results.find(r=>r.variant==='organic').maxSurfaceDelta>0,'linguagem orgânica deve alterar a superfície');assert.deepEqual(errors,[]);await writeFile(`test-results/lmh-cockpit-${process.argv[2]??'comparison'}.json`,JSON.stringify(results,null,2));
}finally{await browser?.close();await server.close();}
