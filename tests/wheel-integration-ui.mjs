import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

// Mesmo projeto, posições e iluminação. A comparação isola as normais da chapa.
const html='<html><meta charset="utf-8"><body style="margin:0;background:#181c21;color:white;font:16px sans-serif"><div style="display:flex"><section><p>Triangulação do recorte</p><div id="before" style="width:800px;height:650px"></div></section><section><p>Superfície autoral</p><div id="after" style="width:800px;height:650px"></div></section></div></body></html>';
const server=await createServer({server:{host:'127.0.0.1',port:5222,strictPort:true},plugins:[{name:'wheel-integration-qa',configureServer(server){server.middlewares.use((req,res,next)=>{if(req.url!=='/__wheel-integration')return next();res.setHeader('Content-Type','text/html');res.end(html);});}}]});
const study=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):null;
let browser;
try{
  await server.listen();browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1600,height:700}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:5222/__wheel-integration');
  const result=await page.evaluate(async(study)=>{
    const {BodyScene}=await import('/src/ui/scene.ts');
    const {createBodyPreset}=await import('/src/core/body-presets.ts');
    const {wheelDesign,withWheelDesign,cutoutPoints}=await import('/src/core/wheel-design.ts');
    const {buildMesh,validateMesh}=await import('/src/core/geometry.ts');
    let p=createBodyPreset('sedan-modern'),d=structuredClone(wheelDesign(p,'front'));
    d.shape='square';d.points=cutoutPoints('square');d.width=860;d.depth=310;
    d.fender={...d.fender,enabled:true,style:'box',width:1020,height:470,projection:100};d.lip={style:'rounded',width:50,projection:12};
    p=withWheelDesign(p,'front',d);
    p=withWheelDesign(p,'rear',{...d,shape:'elliptical',points:cutoutPoints('elliptical'),width:900,height:350,fender:{...d.fender,projection:65}});
    if(study)p=study;
    const mesh=buildMesh(p),scenes=[];
    for(const [id,data] of [['before',{...mesh,bodyNormals:undefined}],['after',mesh]]){
      const scene=new BodyScene(document.getElementById(id),()=>{});scene.setEditing(false);
      scene.update(p,data,p.sections[0].id,'reflection',false,false,false,'shoulder');scene.setView('perspective');scenes.push(scene);
    }
    window.wheelComparison={scenes,p,mesh};
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {issues:validateMesh(mesh),normals:mesh.bodyNormals?.length,positions:mesh.positions.length};
  },study);
  assert.deepEqual(result.issues,[]);assert.equal(result.normals,result.positions);
  await mkdir('test-results',{recursive:true});
  await page.screenshot({path:'test-results/wheel-integration-comparison.png'});
  if(study){
    await page.evaluate(()=>{for(const scene of window.wheelComparison.scenes){scene.camera.position.set(-3.5,2.8,-3.8);scene.controls.target.set(-1.2,.65,0);scene.controls.update();scene.render();}});
    await page.screenshot({path:'test-results/hatch-hood-comparison.png'});
    await page.evaluate(()=>{for(const scene of window.wheelComparison.scenes){scene.camera.position.set(1.7,1.8,-2.5);scene.controls.target.set(1.1,1.15,0);scene.controls.update();scene.render();}});
    await page.screenshot({path:'test-results/hatch-window-comparison.png'});
    const issues=await page.evaluate(async()=>{
      const {wheelDesign,withWheelDesign}=await import('/src/core/wheel-design.ts');
      const {buildMesh,validateMesh}=await import('/src/core/geometry.ts');
      const source=window.wheelComparison.p,d=wheelDesign(source,'front');
      const p=withWheelDesign(source,'front',{...d,fender:{...d.fender,construction:'separate',enabled:true,followBody:true,projection:45}});
      const mesh=buildMesh(p),scene=window.wheelComparison.scenes[1];
      scene.update(p,mesh,p.sections[0].id,'clay',false,true,false,'shoulder');
      for(const scene of window.wheelComparison.scenes){scene.camera.position.set(-3.3,1.9,-2.9);scene.controls.target.set(-1.1,.65,0);scene.controls.update();scene.render();}
      document.querySelectorAll('section p')[0].textContent='Body sem fender';document.querySelectorAll('section p')[1].textContent='Fender com retorno interno';
      return validateMesh(mesh);
    });
    assert.deepEqual(issues,[]);await page.screenshot({path:'test-results/hatch-fender-return.png'});
  }
  await page.evaluate(()=>{for(const scene of window.wheelComparison.scenes)scene.setView('side');});
  await page.screenshot({path:'test-results/wheel-integration-comparison-side.png'});
  const fitResult=await page.evaluate(async()=>{
    const {fitFenderToBody,wheelDesign,withWheelDesign}=await import('/src/core/wheel-design.ts');
    const {buildMesh,validateMesh}=await import('/src/core/geometry.ts');
    let p=window.wheelComparison.p;
    for(const axle of ['front','rear']){
      const d=wheelDesign(p,axle),fit=fitFenderToBody(p,axle);
      if(!fit)throw new Error('O volume não cabe na chapa do estudo de validação.');
      p=withWheelDesign(p,axle,{...d,fender:{...d.fender,...fit}});
    }
    const mesh=buildMesh(p),scene=window.wheelComparison.scenes[1];
    scene.update(p,mesh,p.sections[0].id,'reflection',false,false,false,'shoulder');
    document.querySelectorAll('section p')[0].textContent='Antes do ajuste';
    document.querySelectorAll('section p')[1].textContent='Volume ajustado à chapa';
    for(const scene of window.wheelComparison.scenes)scene.setView('perspective');
    window.wheelComparison.fitted=p;return validateMesh(mesh);
  });
  assert.deepEqual(fitResult,[]);
  await page.screenshot({path:'test-results/wheel-integration-fit.png'});
  await page.evaluate(()=>{for(const scene of window.wheelComparison.scenes)scene.setView('side');});
  await page.screenshot({path:'test-results/wheel-integration-fit-side.png'});
  const exported=await page.evaluate(async()=>{
    const {exportGLB}=await import('/src/ui/scene.ts');
    const data=await exportGLB(window.wheelComparison.fitted),view=new DataView(data);
    const jsonLength=view.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,jsonLength)).trim());
    const body=json.nodes.find(node=>node.name==='Body'),primitives=json.meshes[body.mesh].primitives;
    let count=0;
    for(const primitive of primitives){
      const accessor=json.accessors[primitive.attributes.NORMAL],buffer=json.bufferViews[accessor.bufferView];
      const offset=20+jsonLength+8+(buffer.byteOffset??0)+(accessor.byteOffset??0),stride=buffer.byteStride??12;
      for(let i=0;i<accessor.count;i++){
        const normal=[0,1,2].map(k=>view.getFloat32(offset+i*stride+k*4,true)),length=Math.hypot(...normal);
        if(!normal.every(Number.isFinite)||Math.abs(length-1)>.001)throw new Error('Normal inválida no GLB.');
        count++;
      }
    }
    return {count,materials:json.materials.map(material=>material.name)};
  });
  assert.ok(exported.count>0);assert.ok(exported.materials.includes('Wheelwell'));
  assert.deepEqual(errors,[]);
  console.log('Integração: comparação de normais com posições idênticas, ajuste do volume à chapa, capturas 3D/lateral e normais válidas no GLB passaram.');
}finally{await browser?.close();await server.close();}
