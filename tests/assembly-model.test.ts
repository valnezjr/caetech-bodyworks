import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assemblyBaseId,assemblyCatalog,assemblyPreset,assemblyPresets,buildAssembly,updateAssembly,assemblyStations,parseAssembly} from '../src/core/assembly-model.ts';
import {buildModularMesh} from '../src/core/modular-mesh.ts';
import {edgePoint,moveBodyNode,resizeBodyModule} from '../src/core/modular-body.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {createGuidedAssemblyProject,createModularVolumeProject} from '../src/core/modular-preset.ts';
import {readProject,serializeProject} from '../src/core/project.ts';
import * as H from '../src/core/history.ts';

test('silhuetas têm carroceria fechada, vidros, simetria e extremos constantes',()=>{
 for(const preset of assemblyPresets){const c=assemblyPreset(preset.id),body=buildAssembly(c),mesh=buildModularMesh(body,4);
  assert.deepEqual(validateMesh(mesh),[],preset.id);assert.ok(mesh.regions!.includes(4));
  assert.equal(Math.min(...body.nodes.map(n=>n.position[0])),-c.length/2);assert.equal(Math.max(...body.nodes.map(n=>n.position[0])),c.length/2);
  assert.equal(body.patches.length,assemblyStations*6);
  assert.equal(mesh.faceModules!.length,mesh.indices.length/3);
  const q=new Set(Array.from({length:mesh.positions.length/3},(_,i)=>Array.from(mesh.positions.slice(i*3,i*3+3)).map(n=>Math.round(n*1e6)).join(',')));
  for(let i=0;i<mesh.positions.length;i+=3){const p=Array.from(mesh.positions.slice(i,i+3));assert.ok(q.has([p[0],p[1],-p[2]].map(n=>Math.round(n*1e6)).join(',')));}
 }
});
test('cabine nasce sobre o carro e para-lama só afeta seu eixo',()=>{
 const c=assemblyPreset('sedan'),without=buildAssembly({...c,parts:c.parts.filter(p=>p.kind!=='cabin')}),withCabin=updateAssembly(without,c);
 assert.equal(withCabin.nodes.length,without.nodes.length);assert.equal(withCabin.edges.length,without.edges.length);
 assert.ok(Math.max(...withCabin.nodes.map(n=>n.position[1]))>Math.max(...without.nodes.map(n=>n.position[1])));
 assert.deepEqual(without.nodes.map(n=>n.position[0]),withCabin.nodes.map(n=>n.position[0]),'cabine não prolonga a carroceria');
 const template=assemblyCatalog.find(p=>p.kind==='front-fenders')!,next=updateAssembly(withCabin,{...c,parts:[...c.parts,template]});
 const before=new Map(withCabin.nodes.map(n=>[n.id,n.position]));let changed=0;
 for(const n of next.nodes){const old=before.get(n.id)!;if(n.position[1]!==old[1]||n.position[2]!==old[2]){changed++;assert.ok(Math.abs(n.position[0]+c.wheelbase/2)<template.length/2+.01);}}
 assert.ok(changed>0);assert.deepEqual(validateMesh(buildModularMesh(next,4)),[]);
});
test('catálogo usa as regiões físicas sem aumentar comprimento nem abrir a pele',()=>{
 const c=assemblyPreset('sedan');c.parts=assemblyCatalog.map(({kind,length,height,width})=>({kind,length,height,width}));const body=buildAssembly(c);
 assert.deepEqual(validateMesh(buildModularMesh(body,4)),[]);
 for(const module of body.modules)assert.ok(body.patches.some(p=>p.module===module.id),module.id);
 assert.equal(Math.min(...body.nodes.map(n=>n.position[0])),-c.length/2);
});
test('autoria local, histórico e arquivo sobrevivem ao ajuste de proporções',()=>{
 const project=createGuidedAssemblyProject(),body=project.modularBody!,n=body.nodes.find(n=>n.id==='car-n32-1')!;
 const authored=moveBodyNode(body,n.id,[n.position[0],n.position[1]+22,n.position[2]]),changed=resizeBodyModule(authored,assemblyBaseId,2,2000),expected=buildAssembly(changed.assembly!);
 assert.ok(Math.abs(changed.nodes.find(p=>p.id===n.id)!.position[1]-expected.nodes.find(p=>p.id===n.id)!.position[1]-22)<1e-6);
 const next={...project,modularBody:changed},h=H.change(H.history(project),next);
 assert.deepEqual(H.redo(H.undo(h)).present,next);
 assert.deepEqual(readProject(serializeProject(next)).modularBody,changed);
 assert.ok(!createModularVolumeProject().modularBody!.assembly,'arquivo do laboratório anterior mantém seu modo');
 assert.deepEqual(validateMesh(buildMesh(next,4)),[]);
});
test('limites rejeitam configuração inválida sem alterar fonte',()=>{
 const c=assemblyPreset('sedan'),before=JSON.stringify(c);
 assert.throws(()=>parseAssembly({...c,width:NaN}));assert.throws(()=>parseAssembly({...c,parts:[...c.parts,c.parts[0]]}));
 assert.throws(()=>parseAssembly({...c,cabinPosition:2}));assert.equal(JSON.stringify(c),before);
});

test('controles extremos mantêm fechamento e limites dos eixos',()=>{
 const source=buildAssembly(assemblyPreset('sedan'));
 for(const change of [{length:2500},{length:6500},{width:1200},{width:2400},{height:450},{height:950},{clearance:60},{clearance:250},{wheelRadius:250},{wheelRadius:420},{cabinPosition:.32},{cabinPosition:.7}]){
  const next=updateAssembly(source,{...source.assembly!,...change});
  assert.deepEqual(validateMesh(buildModularMesh(next,4)),[],JSON.stringify(change));
  assert.ok(next.assembly!.wheelbase<=next.assembly!.length-Math.max(900,2*(next.assembly!.wheelRadius+120)));
 }
});

test('arcos mantêm folga sobre os pneus em diferentes alturas e diâmetros',()=>{
 for(const wheelRadius of [250,330,420])for(const clearance of [60,150,250]){
  const c={...assemblyPreset('sedan'),wheelRadius,clearance},b=buildAssembly(c);
  for(let i=0;i<assemblyStations;i++)for(let k=0;k<=8;k++){
   const p=edgePoint(b,`car-l${i}-4`,k/8),d=Math.min(Math.abs(p[0]+c.wheelbase/2),Math.abs(p[0]-c.wheelbase/2));
   if(d>wheelRadius)continue;
   const tire=wheelRadius+Math.sqrt(wheelRadius*wheelRadius-d*d);
   assert.ok(p[1]>=tire+15,`folga insuficiente: raio ${wheelRadius}, solo ${clearance}, x ${p[0]}`);
  }
 }
});
