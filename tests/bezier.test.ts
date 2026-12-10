import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyCurve,evaluateBezier,resizeBezier,blendBezier,parseBezier } from '../src/core/bezier.ts';
import { createProject,readProject,serializeProject } from '../src/core/project.ts';
import { buildMesh } from '../src/core/geometry.ts';

test('subdivisão Bézier preserva curva editada e redução restaura alças não editadas',()=>{
  const curve=emptyCurve([0,.3,1]);curve.knots[0].outgoing=[80,60];curve.knots[1].incoming=[-30,20];curve.knots[1].value=[40,50];curve.knots[1].outgoing=[150,80];
  const refined=resizeBezier(curve,2),restored=resizeBezier(refined,0);
  for(let i=0;i<=200;i++)for(const candidate of [refined,restored]){
    const a=evaluateBezier(curve,i/200),b=evaluateBezier(candidate,i/200);
    assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8);
  }
});
test('alças e densidade persistem e alteram geometria sem depender dos pontos vizinhos',()=>{
  const project=createProject(),before=buildMesh(project);
  const curve=resizeBezier(emptyCurve(),2);curve.knots[1].value=[80,60];curve.knots[1].incoming=[80,60];curve.knots[1].outgoing=[120,80];
  project.sections[3].profileBezier=Array.from({length:5},()=>emptyCurve());project.sections[3].profileBezier[2]=curve;
  project.designBezier={'roof-center':resizeBezier(emptyCurve([0,.5,1]),1)};
  project.designBezier['roof-center']!.knots[2].outgoing=[90,0];
  const restored=readProject(serializeProject(project));
  assert.deepEqual(restored.sections[3].profileBezier,project.sections[3].profileBezier);
  assert.deepEqual(restored.designBezier,project.designBezier);
  const after=buildMesh(restored);
  assert.notDeepEqual(after.positions,before.positions);
  assert.ok(after.positions.every(Number.isFinite));
});

test('envelopes Macro e transições Meso persistem e compõem o refinamento Micro',()=>{
  const p=createProject(),baseline=buildMesh(p);
  const envelope=emptyCurve([0,.5,1]);envelope.knots[1].value=[60,80];envelope.knots[1].incoming=[60,80];envelope.knots[1].outgoing=[60,80];
  p.layout.volumeBezier={cabin:envelope};
  const macro=buildMesh(p);assert.notDeepEqual(macro.positions,baseline.positions);
  const transition=emptyCurve([0,.5,1]);transition.knots[1].value=[100,0];transition.knots[1].incoming=[100,0];transition.knots[1].outgoing=[100,0];
  p.transitionBezier={width:transition};
  const meso=buildMesh(p);assert.notDeepEqual(meso.positions,macro.positions);
  p.designBezier={'roof-center':envelope};
  assert.notDeepEqual(buildMesh(p).positions,meso.positions);
  const restored=readProject(serializeProject(p));
  assert.deepEqual(restored.layout.volumeBezier,p.layout.volumeBezier);assert.deepEqual(restored.transitionBezier,p.transitionBezier);
  assert.deepEqual(buildMesh(restored).positions,buildMesh(p).positions);
});

test('interpolar perfis com a mesma parametrização preserva exatamente suas curvas',()=>{
  const a=emptyCurve([0,.4,1]);
  a.knots[0].outgoing=[130,-70];a.knots[0].outgoingU=.08;
  a.knots[1].incoming=[-40,90];a.knots[1].incomingU=.3;
  a.knots[1].value=[35,20];a.knots[1].outgoing=[200,60];
  const b=structuredClone(a);b.knots[0].outgoing=[-60,100];b.knots[1].value=[70,-20];
  for(const other of [a,b,undefined])for(const weight of [.2,.5,.8]){
    const blended=parseBezier(blendBezier(a,other,weight));
    for(let i=0;i<=100;i++){
      const u=i/100,left=evaluateBezier(a,u),right=evaluateBezier(other,u),actual=evaluateBezier(blended,u);
      for(let axis=0;axis<2;axis++)assert.ok(Math.abs(actual[axis]-((1-weight)*left[axis]+weight*right[axis]))<1e-7);
    }
  }
});
test('reduzir densidade após editar alças mantém um projeto válido',()=>{
  const curve=resizeBezier(emptyCurve([0,.5,1]),1);
  curve.knots[1].u=.1;curve.knots[1].incomingU=.04;curve.knots[1].outgoingU=.2;
  curve.knots[0].outgoing=[1000,-1000];curve.knots[0].outgoingU=.09;
  curve.knots[2].incoming=[-1000,1000];curve.knots[2].incomingU=.11;
  curve.knots[2].outgoingU=.74;
  curve.knots[4].incomingU=.76;
  assert.doesNotThrow(()=>parseBezier(curve));
  const reduced=resizeBezier(curve,0);
  assert.doesNotThrow(()=>parseBezier(reduced));
  assert.deepEqual(reduced.knots.map(k=>k.value),[curve.knots[0].value,curve.knots[2].value,curve.knots[4].value]);
});
