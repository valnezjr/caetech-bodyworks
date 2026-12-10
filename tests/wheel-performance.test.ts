import test from 'node:test';
import assert from 'node:assert/strict';
import {createHatchbackProject,createProject,readProject,serializeProject} from '../src/core/project.ts';
import {buildMesh,validateMesh,sampleSection,wheelSurfacePoint} from '../src/core/geometry.ts';
import {wheelDesign,withWheelDesign} from '../src/core/wheel-design.ts';
import {wheelCanvasPaths} from '../src/core/wheel-canvas.ts';
import {wheelBodyNormal} from '../src/core/wheel-surface-normals.ts';
import {emptyCurve} from '../src/core/bezier.ts';
import {createBodyProjector} from '../src/core/body-projection.ts';
import {withGeometryCache} from '../src/core/geometry-cache.ts';

test('cache do body separado sobrevive à transferência e invalida mudanças na abertura',()=>{
  let p=createProject(),d=wheelDesign(p,'front');d.fender={...d.fender,construction:'separate',enabled:true,followBody:true};p=withWheelDesign(p,'front',d);
  const first=buildMesh(p),stored=first.positions.slice(),firstPiece=first.parts![0].mesh.positions.slice();
  structuredClone(first,{transfer:[first.positions.buffer,first.indices.buffer,first.uv.buffer,first.bodyNormals!.buffer,first.regions!.buffer]});
  d=structuredClone(d);d.fender.projection=90;p=withWheelDesign(p,'front',d);
  const next=buildMesh(p);assert.deepEqual(next.positions,stored);assert.notDeepEqual(next.parts![0].mesh.positions,firstPiece);
  assert.deepEqual(validateMesh(next),[]);
  const preview=buildMesh(p,6,true);assert.deepEqual(validateMesh(preview),[]);
  d.width=900;p=withWheelDesign(p,'front',d);const changed=buildMesh(p,6,true);
  assert.notDeepEqual(changed.positions,preview.positions);assert.deepEqual(validateMesh(changed),[]);
  assert.deepEqual(readProject(serializeProject(p)),p);
});

test('atualização assíncrona da malha não reconstrói a curva da abertura',()=>{
  const p=createProject(),first=wheelCanvasPaths(p,'front','opening',3,1,buildMesh(p));
  const next=wheelCanvasPaths(p,'front','opening',3,1,buildMesh(p,12));
  assert.equal(next,first);
});

test('perfis físicos e de deslocamento atravessam seções sem salto no capô',()=>{
  const p=createHatchbackProject();p.refinement={version:1};
  p.surfaceTreatments={'roof-center':{kind:'integrated',width:100},'roof-edge':{kind:'integrated',width:80}};
  const legacy=emptyCurve([0,1]);legacy.knots.forEach((k,i)=>{k.value=[25-i*10,0];k.incoming=[25-i*10,0];k.outgoing=[25-i*10,0];});
  const physical=emptyCurve([0,1]);physical.basis='physical';physical.knots[1].incoming=[40,-145];
  p.sections[1].profileBezier=Array.from({length:5},(_,i)=>i<3?structuredClone(legacy):emptyCurve());p.sections[2].profileBezier=Array.from({length:5},(_,i)=>i<3?structuredClone(physical):emptyCurve());
  const before=serializeProject(p);
  withGeometryCache(()=>{
    for(const section of p.sections.slice(1,4))for(const segment of [0,1,2])for(const u of [.2,.5,.8]){
      const a=wheelSurfacePoint(p,sampleSection(p,section.t-1e-7),segment,u),b=wheelSurfacePoint(p,sampleSection(p,section.t+1e-7),segment,u);
      assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.02,'a superfície mudou de base ao cruzar uma seção');
      const n=wheelBodyNormal(p,section.t-1e-6,segment,u),m=wheelBodyNormal(p,section.t+1e-6,segment,u);
      if(segment===0)assert.ok(n.reduce((sum,v,i)=>sum+v*m[i],0)>.999,'normal descontínua na seção');
    }
  });
  assert.equal(serializeProject(p),before);
});

test('retorno interno do fender chega à abertura do body com material da caixa',()=>{
  let p=createProject(),d=wheelDesign(p,'front');d.fender={...d.fender,construction:'separate',enabled:true,followBody:true,projection:80};p=withWheelDesign(p,'front',d);
  const mesh=buildMesh(p),projector=createBodyProjector(mesh);
  for(const part of mesh.parts!){
    assert.deepEqual(validateMesh(part.mesh),[]);assert.ok(part.mesh.regions!.some(r=>r===1));
    const m=part.mesh,stride=m.ringSize,layer=m.positions.length/6;
    for(let row=0;row<m.rings;row++){
      const id=layer+row*stride,x=m.positions[id*3]*1000,y=m.positions[id*3+1]*1000,z=Math.abs(m.positions[id*3+2]*1000);
      assert.ok(Math.abs(z-projector(x,y)[2]-.5)<.03,'vão entre a caixa e a parte interna do fender');
    }
  }
});

test('faixa pintada da janela acompanha reflexão da chapa e acabamento preto permanece próprio',async()=>{
  const {createBodyMaterials,configureWindowMaterials}=await import('../src/ui/window-materials.ts');
  const {createSideWindows}=await import('../src/core/side-windows.ts');
  const p=createProject(),materials=createBodyMaterials(p),body=materials[0],pillar=materials[3];
  body.roughness=.17;body.metalness=.65;body.envMapIntensity=.8;configureWindowMaterials(materials,p);
  assert.equal(pillar.roughness,body.roughness);assert.equal(pillar.metalness,body.metalness);assert.equal(pillar.envMapIntensity,body.envMapIntensity);
  p.sideWindows={...createSideWindows(p),pillarFinish:'black'};configureWindowMaterials(materials,p);
  assert.equal(pillar.metalness,0);assert.equal(pillar.roughness,.5);
  materials.forEach(m=>m.dispose());
});

test('estudo que bloqueava o carregamento gera molduras fechadas sem alterar a autoria',async()=>{
  const {readFile}=await import('node:fs/promises');
  const p=readProject(await readFile(new URL('./fixtures/window-loading.caebody',import.meta.url),'utf8')),before=serializeProject(p);
  const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.ok(mesh.positions.length>3000);
  assert.ok(mesh.regions!.some(region=>region===2));assert.ok(mesh.regions!.some(region=>region===4));
  assert.equal(serializeProject(p),before);
});
