import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {readProject} from '../src/core/project.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
const project=JSON.parse(await readFile(new URL('./fixtures/panel-rear-windshield.caebody',import.meta.url),'utf8'));
console.log('Construindo os recortes do estudo recuperado…');
const mesh=buildMesh(readProject(JSON.stringify(project)));assert.deepEqual(validateMesh(mesh),[]);
console.log('Recortes completos: malha fechada.');
const server=await createServer({server:{host:'127.0.0.1',port:5232,strictPort:true,hmr:false},plugins:[{name:'rear-test',configureServer(server){server.middlewares.use('/__rear-test',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<html><body style="margin:0"><div id="view" style="width:1200px;height:900px"></div></body></html>');});}}]});await server.listen();let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1200,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:5232/__rear-test');
 await page.evaluate(async({project,mesh})=>{const {BodyScene}=await import('/src/ui/scene.ts');const typed=m=>({...m,positions:new Float32Array(m.positions),uv:new Float32Array(m.uv),indices:new Uint32Array(m.indices),regions:new Uint8Array(m.regions),bodyNormals:m.bodyNormals?new Float32Array(m.bodyNormals):undefined,parts:m.parts?.map(p=>({...p,mesh:typed(p.mesh)}))});window.scene=new BodyScene(document.getElementById('view'),()=>{},()=>{},()=>{});scene.update(project,typed(mesh),project.sections[0].id,'reflection',false,false,false,'roof-edge');scene.camera.position.set(4,3.5,1.3);scene.controls.target.set(1.3,.8,0);scene.camera.lookAt(scene.controls.target);scene.controls.update();}, {project,mesh:JSON.parse(JSON.stringify(mesh,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v))});
 await page.waitForTimeout(500);await mkdir('test-results',{recursive:true});await page.screenshot({path:`test-results/rear-windshield-${process.argv.includes('--baseline')?'before':'after'}.png`});assert.deepEqual(errors,[]);console.log('Vista traseira capturada sem erros.');
}finally{await browser?.close();await server.close();}
