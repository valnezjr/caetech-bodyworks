import test from 'node:test';
import {archCenter,openingHeight,wheelDesign,defaultWheelDesign,withWheelDesign} from '../src/core/wheel-design.ts';
import assert from 'node:assert/strict';
import {createProject,createHatchbackProject,parseProject,readProject,serializeProject,profilePointIds} from '../src/core/project.ts';
import {buildMesh,validateMesh,sectionPoints,sampleSection,interpolateProfileSegment,characterHeight,characterOffset,surfaceAtHeight} from '../src/core/geometry.ts';

test('tratamentos alteram a geometria e preservam o refino local ao voltar ao perfil',()=>{
  const p=createProject(),sections=structuredClone(p.sections),baseline=buildMesh(p),results=[];
  for(const kind of ['marked','rounded','integrated'] as const){
    const next=parseProject({...p,surfaceTreatments:{shoulder:{kind,width:80}}});
    assert.deepEqual(next.sections,sections);assert.deepEqual(readProject(serializeProject(next)),next);
    const mesh=buildMesh(next);assert.deepEqual(validateMesh(mesh),[]);results.push(mesh.positions);
  }
  assert.notDeepEqual(results[0],results[1]);assert.notDeepEqual(results[1],results[2]);
  assert.deepEqual(buildMesh({...p,surfaceTreatments:{}}),baseline);
  for(const id of profilePointIds)for(const kind of ['marked','rounded','integrated'] as const){
    const next={...p,surfaceTreatments:{[id]:{kind,width:80}}};assert.deepEqual(validateMesh(buildMesh(next)),[],`${id}/${kind}`);
  }
  assert.throws(()=>parseProject({...p,surfaceTreatments:{shoulder:{kind:'invalid',width:80}}}));
});
test('arredondada une tangentes e integrada reduz o salto de curvatura no perfil',()=>{
  const angles:number[]=[],jumps:number[]=[];
  for(const kind of ['marked','rounded','integrated'] as const){
    const p={...createProject(),surfaceTreatments:{shoulder:{kind,width:80}}},s=sampleSection(p,.45),corners=sectionPoints(p,s),e=1e-4;
    const left=(u:number)=>interpolateProfileSegment(s,1,corners[1],corners[2],u,p),right=(u:number)=>interpolateProfileSegment(s,2,corners[2],corners[3],u,p);
    const node=left(1),l1=left(1-e),l2=left(1-2*e),r1=right(e),r2=right(2*e);
    assert.deepEqual(node,right(0));
    const vl=node.map((v,j)=>(v-l1[j])/e),vr=r1.map((v,j)=>(v-node[j])/e);
    const cosine=vl.reduce((sum,v,j)=>sum+v*vr[j],0)/Math.hypot(...vl)/Math.hypot(...vr);
    angles.push(Math.acos(Math.max(-1,Math.min(1,cosine))));
    const cl=node.map((v,j)=>(v-2*l1[j]+l2[j])/(e*e)),cr=r2.map((v,j)=>(v-2*r1[j]+node[j])/(e*e));
    jumps.push(Math.hypot(...cl.map((v,j)=>v-cr[j])));
  }
  assert.ok(angles[0]>.05);assert.ok(angles[1]<.001);assert.ok(angles[2]<.001);
  assert.ok(jumps[2]<jumps[1]*.01,'integração deve reduzir a descontinuidade de curvatura transversal');
});
test('hatchback de validação regenera, permanece fechado e preserva autoria ao reabrir',()=>{
  const p=createHatchbackProject(),mesh=buildMesh(p);
  assert.equal(p.layout.architecture,'two-volume');assert.ok(p.layout.cabinEnd>.9);
  assert.deepEqual(validateMesh(mesh),[]);assert.deepEqual(mesh,buildMesh(readProject(serializeProject(p))));
});


test('Character Lines unem a trajetória e o relevo sem cúspides ou saltos',()=>{
  const p=createProject();
  const line={id:'character-test',name:'Linha de teste',enabled:true,depth:60,influence:120,continuity:.5,
    points:[{t:0,height:600},{t:.3,height:700},{t:.65,height:640},{t:1,height:750}]};
  p.characterLines=[line];
  const e=1e-5;
  for(const point of line.points.slice(1,-1)){
    const left=(characterHeight(line,point.t)-characterHeight(line,point.t-e))/e;
    const right=(characterHeight(line,point.t+e)-characterHeight(line,point.t))/e;
    assert.ok(Math.abs(left-right)<.2,'a trajetória precisa ter tangente contínua');
  }
  const x=0,y=characterHeight(line,.5),offset=(height:number,z=800)=>characterOffset(p,[x,height,z]);
  assert.ok(Math.abs(offset(y+.01)-offset(y))/.01<.001,'a crista não pode ter cúspide');
  assert.equal(offset(y+line.influence),0);
  assert.ok(Math.abs(offset(y+line.influence-.01))/.01<.001,'a borda deve integrar a lateral');
  assert.ok(Math.abs(offset(y,80)-offset(y,79.999))<.001,'a proximidade do centro não pode criar um degrau');
  assert.equal(offset(y,-800),-offset(y,800));
});

test('Character Lines refinam a malha e preservam fechamento, simetria e persistência',()=>{
  const p=createHatchbackProject();p.characterLines=[];
  const baseline=buildMesh(p);
  p.characterLines=[{id:'character-test',name:'Relevo lateral',enabled:true,depth:45,influence:90,continuity:.7,
    points:[{t:0,height:680},{t:.4,height:730},{t:.7,height:690},{t:1,height:750}]}];
  const mesh=buildMesh(p);
  assert.ok(mesh.positions.length>baseline.positions.length,'relevo estreito precisa de resolução local');
  assert.deepEqual(validateMesh(mesh),[]);
  const widths=Array.from({length:mesh.positions.length/3},(_,i)=>mesh.positions[i*3+2]);
  assert.ok(Math.abs(Math.max(...widths)+Math.min(...widths))<.001,'limites laterais simétricos');
  assert.deepEqual(mesh,buildMesh(readProject(serializeProject(p))));
});


test('Character Line preserva toda a caixa e retorna na lateral',()=>{
  for(const custom of [false,true]){
    let p=createProject();if(custom)p=withWheelDesign(p,'front',defaultWheelDesign());
    const x=archCenter(p,'front'),y=openingHeight(p,'front',x),s=sampleSection(p,x/p.length+.5),corners=sectionPoints(p,s);
    const edge=surfaceAtHeight(p,sampleSection(p,x/p.length+.5),y).point[2];
  const inner=Math.max(80,edge-wheelDesign(p,'front').depth);
    p.characterLines=[{id:'arch-line',name:'Linha no arco',enabled:true,depth:50,influence:160,continuity:.7,points:[{t:0,height:y},{t:1,height:y}]}];
    const outer=characterOffset(p,[x,y,edge]);assert.equal(outer,0,'a borda externa não deve herdar o relevo');
    assert.ok(characterOffset(p,[0,y,edge])>0,'o relevo deve continuar na lateral entre as caixas');
    assert.equal(characterOffset(p,[x,y,inner]),0,'o fundo da caixa não deve receber o relevo');
    for(const u of [.25,.5,.75])assert.ok(Math.abs(characterOffset(p,[x,y,inner+(edge-inner)*u])-outer*u)<1e-6);
    assert.deepEqual(validateMesh(buildMesh(p)),[]);
  }
});
