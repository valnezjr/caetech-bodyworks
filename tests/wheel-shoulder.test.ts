import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,readProject,serializeProject} from '../src/core/project.ts';
import {archCenter,defaultWheelDesign,withWheelDesign,wheelShoulderHeight,wheelDesignOffset} from '../src/core/wheel-design.ts';
import {buildMesh,sampleSection,sectionPoints,surfaceAtHeight,validateMesh,wheelArchIssues} from '../src/core/geometry.ts';
import {createFenderSurface} from '../src/core/fender-mesh.ts';
import {createBodyProjector} from '../src/core/body-projection.ts';
import * as History from '../src/core/history.ts';

function prototype(){
  const p=createProject();p.endCaps=undefined;p.floor=200;
  p.sections=p.sections.map(s=>({...s,width:1800,roof:600,shoulder:500,roofRatio:.3,
    profileControls:s.profileControls.map(c=>({...c,dy:c.id==='widest'?300:0}))}));
  const d=defaultWheelDesign(300,150);d.fender.enabled=true;d.fender.height=500;d.fender.influence=200;
  return withWheelDesign(withWheelDesign(p,'rear',{...d,enabled:false}),'front',d);
}

test('ombro acima do capô permite abertura alta sem elevar a região central',()=>{
  const p=prototype(),x=archCenter(p,'front'),s=sampleSection(p,x/p.length+.5),height=630;
  assert.ok(height>s.roof);assert.ok(wheelShoulderHeight(p,x)>height+60);
  assert.deepEqual(wheelArchIssues(p),[]);
  const hit=surfaceAtHeight(p,s,height);
  assert.equal(hit.segment,3,'a caixa deve encontrar a face externa abaixo do ombro');
  assert.ok(hit.point[2]>800);
  assert.equal(wheelDesignOffset(p,[x,600,0]),0,'o centro do capô deve permanecer independente');
  assert.equal(wheelDesignOffset(p,[x,wheelShoulderHeight(p,x),900]),0);
  const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
  const restored=readProject(serializeProject(p));assert.deepEqual(restored,readProject(serializeProject(restored)));
  const h=History.change(History.history(createProject()),p);assert.equal(History.redo(History.undo(h)).present,p);
});

test('recorte escolhe a lateral externa quando o capô cruza a mesma altura',()=>{
  const p=prototype(),x=archCenter(p,'front'),s=sampleSection(p,x/p.length+.5),height=580;
  const hit=surfaceAtHeight(p,s,height);
  assert.equal(hit.segment,3);assert.ok(hit.point[2]>800);
  assert.ok(sectionPoints(p,s)[0][1]>height);
});

test('peça separada assenta abaixo do ombro autoral sem usar Beltline ou referência limpa',()=>{
  const p=prototype(),d=p.wheelArches.axles!.front!;d.fender.construction='separate';
  const bodyProject={...p,wheelArches:{...p.wheelArches,enabled:false}};
  const contact=createBodyProjector(buildMesh(bodyProject));
  const surface=createFenderSurface(p,bodyProject,'front',d,1,contact),row=surface.arcRow(.5),join=surface.sample(row,1);
  assert.ok(join[1]>600,'o encaixe não deve ser cortado na altura do capô/Beltline');
  assert.ok(join[1]<=wheelShoulderHeight(p,join[0])-19.9);
  assert.ok(Math.abs(join[2]-contact(join[0],join[1])[2]-.5)<1e-5);
  const mesh=buildMesh(p);assert.equal(mesh.parts?.length,2);assert.deepEqual(validateMesh(mesh),[]);
});
