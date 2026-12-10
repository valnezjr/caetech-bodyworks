import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,parseProject,serializeProject,readProject} from '../src/core/project.ts';
import {canvasPaths,moveCanvasPoints,moveCanvasHandle,densityProject} from '../src/core/canvas-edit.ts';
import type {CanvasTool} from '../src/core/canvas-edit.ts';
import {buildMesh,validateMesh,characterHeight} from '../src/core/geometry.ts';
import {defaultWheelDesign} from '../src/core/wheel-design.ts';
test('silhueta cobre frente e traseira até o assoalho e comanda a própria malha',()=>{
  for(const path of [1,2]){
    const p=createProject(),tool:CanvasTool={layer:'macro',kind:'design',line:'roof-center',volume:'front',parameter:'roof',section:p.sections[0].id,character:''};
    assert.equal(canvasPaths(p,tool).length,3);
    const before=canvasPaths(p,tool)[path].point(.5),next=moveCanvasPoints(p,tool,[{path,knot:2}],[path===1?-40:40,0,0]),after=canvasPaths(next,tool)[path].point(.5);
    assert.ok(Math.abs(after[0]-before[0])>30);
    const handled=moveCanvasHandle(next,tool,{path,knot:2},'outgoing',[15,10,0],true),mesh=buildMesh(handled);
    assert.deepEqual(validateMesh(mesh),[]);
    for(const u of [0,.25,.5,.75,1]){const q=canvasPaths(handled,tool)[path].point(u);assert.ok(Array.from({length:mesh.positions.length/3},(_,i)=>i).some(i=>Math.hypot(...q.map((v,j)=>mesh.positions[i*3+j]-v/1000))<1e-6),'linha deve pertencer à malha');}
    assert.deepEqual(readProject(serializeProject(handled)),handled);
    assert.deepEqual(validateMesh(buildMesh(densityProject(handled,tool,1))),[]);
  }
});
test('integração redistribui faixas sem deslocar os arcos ou romper fenders separados',()=>{
  const p=createProject(),d=defaultWheelDesign();d.fender={...d.fender,enabled:true,construction:'separate'};p.wheelArches.axles={front:d,rear:structuredClone(d)};
  const tool:CanvasTool={layer:'meso',kind:'design',line:'shoulder',volume:'front',parameter:'roof',section:p.sections[0].id,character:''};
  const q={...p,endFlow:{front:1,rear:1}};
  assert.deepEqual(canvasPaths(q,tool).map(path=>path.point(.5)),canvasPaths(p,tool).map(path=>path.point(.5)));
  const original=buildMesh(p),flow=buildMesh(q);assert.notDeepEqual(original.positions,flow.positions);assert.deepEqual(validateMesh(flow),[]);assert.equal(flow.parts?.length,4);
});
test('Surface Flow propaga a principal, converge/diverge e bloqueia ciclos',()=>{
  const p=createProject(),source={id:'source',name:'Principal',enabled:true,depth:20,influence:80,continuity:.5,bezier:undefined,points:[{t:0,height:600},{t:.5,height:650},{t:1,height:600}]},target={...source,id:'target',flow:{source:'source',mode:'parallel' as const,strength:1,offset:-80,start:0,end:1}};p.characterLines=[source,target];
  assert.ok(Math.abs(characterHeight(target,.5,p)-characterHeight(source,.5,p)+80)<1e-8);
  const moved={...p,characterLines:[{...source,points:source.points.map(q=>({...q,height:q.height+30}))},target]};
  assert.ok(Math.abs(characterHeight(target,.5,moved)-characterHeight(target,.5,p)-30)<1e-8);
  for(const mode of ['converge','diverge'] as const){const q={...target,flow:{...target.flow,mode}},a=characterHeight(q,0,p)-characterHeight(source,0,p),b=characterHeight(q,1,p)-characterHeight(source,1,p);assert.ok(mode==='converge'?Math.abs(b)<Math.abs(a):Math.abs(a)<Math.abs(b));}
  assert.deepEqual(readProject(serializeProject(p)),p);
  assert.throws(()=>parseProject({...p,characterLines:[{...source,flow:{...target.flow,source:'target'}},target]}),/ciclos/);
  assert.throws(()=>parseProject({...p,characterLines:[{...target,flow:{...target.flow,source:'missing'}}]}),/encontrada/);
});
