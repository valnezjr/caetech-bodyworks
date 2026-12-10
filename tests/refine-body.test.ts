import test from 'node:test';
import assert from 'node:assert/strict';
import {refineBody,fairCurve} from '../src/core/refine-body.ts';
import {createProject,createHatchbackProject,readProject,serializeProject} from '../src/core/project.ts';
import {bodyPresets,createBodyPreset} from '../src/core/body-presets.ts';
import {autoSideWindows} from '../src/core/auto-windows.ts';
import {sampleSection,validateMesh,windowSurfacePoint} from '../src/core/geometry.ts';
import {createSideWindows,windowControlCurves} from '../src/core/side-windows.ts';
import {emptyCurve,evaluateBezier,evaluatePhysical} from '../src/core/bezier.ts';
import type {CanvasPath} from '../src/core/canvas-edit.ts';
import {defaultWheelDesign} from '../src/core/wheel-design.ts';
test('refino mantém seções, dimensões e vincos e remove quebra de inclinação entre ajustes',()=>{
  const p=createProject();p.sections[3].profileControls.find(c=>c.id==='shoulder')!.dy=65;
  const wheel=defaultWheelDesign();wheel.fender={...wheel.fender,enabled:true,construction:'separate'};p.wheelArches.axles={front:wheel,rear:structuredClone(wheel)};
  const before=serializeProject(p),result=refineBody(p),q=result.project,t=p.sections[3].t,epsilon=1e-6;
  const jump=(project:typeof p)=>{const f=(x:number)=>sampleSection(project,x).profileControls.find(c=>c.id==='shoulder')!.dy;return Math.abs((f(t+epsilon)-f(t))/epsilon-(f(t)-f(t-epsilon))/epsilon);};
  assert.ok(jump(q)<jump(p)*.01);assert.deepEqual(q.sections,p.sections);assert.equal(q.length,p.length);assert.equal(q.wheelbase,p.wheelbase);assert.deepEqual(q.wheelArches,p.wheelArches);assert.deepEqual(validateMesh(result.mesh),[]);
  assert.equal(result.mesh.parts?.length,4);
  assert.equal(serializeProject(p),before);assert.deepEqual(readProject(serializeProject(q)),q);assert.equal(refineBody(q).changed,false);
});
test('alças físicas ficam contínuas e sem overshoot mantendo os nós',()=>{
  const curve=emptyCurve([0,.2,.5,.8,1]);curve.basis='physical';curve.knots.forEach(k=>{k.incoming=[130,0];k.outgoing=[-130,0];});
  const base=(u:number):[number,number,number]=>[u*2000,850+150*Math.sin(u*Math.PI),500],path:CanvasPath={id:'test',label:'Perfil',curve,point:base,basePoint:base,axis:0,profile:false,range:[0,1],gain:()=>[1,1]},fair=fairCurve(curve,path);
  const points=(c:typeof curve)=>Array.from({length:129},(_,i)=>evaluatePhysical(c,i/128,base,[1,2])),energy=(p:number[][])=>p.slice(1,-1).reduce((s,q,i)=>s+[0,1,2].reduce((v,j)=>v+(p[i][j]-2*q[j]+p[i+2][j])**2,0),0);
  assert.ok(energy(points(fair))<energy(points(curve))*.2);
  curve.knots.forEach((k,i)=>{assert.deepEqual(fair.knots[i].value,k.value);assert.deepEqual(evaluatePhysical(fair,k.u,base,[1,2]),evaluatePhysical(curve,k.u,base,[1,2]));});
});
test('refino processa seis bases com janelas prontas sem romper a malha',()=>{
  for(const p of [createProject(),createHatchbackProject(),...bodyPresets.map(b=>createBodyPreset(b.id))]){
    p.sideWindows=autoSideWindows(p);const r=refineBody(p);assert.deepEqual(validateMesh(r.mesh),[],p.name);assert.ok(r.project.refinement);assert.equal(r.project.sideWindows?.count,p.sideWindows.count);assert.equal(r.mesh.glassPlanes?.length,p.sideWindows.count*2);
  }
});
test('coluna B afunilada recebe limites paralelos de largura constante',()=>{
  const p=createProject();p.sideWindows=createSideWindows(p);const curves=windowControlCurves(p);
  for(const field of ['value','incoming','outgoing'] as const)curves[0].knots[1][field][0]-=.025;
  p.sideWindows.contours=Object.fromEntries(curves.map((c,i)=>[String(i),c]));const q=refineBody(p).project;
  const widths=(project:typeof p)=>{
    const curves=windowControlCurves(project),at=(i:number,y:number)=>{let lo=i===0?.25:.75,hi=i===0?.5:1;for(let n=0;n<40;n++){const t=(lo+hi)/2,point=windowSurfacePoint(project,evaluateBezier(curves[i],t));if((point[1]<y)===(i===0))lo=t;else hi=t;}return windowSurfacePoint(project,evaluateBezier(curves[i],(lo+hi)/2))[0];};
    const low=950,high=1200;return [low,(low+high)/2,high].map(y=>at(1,y)-at(0,y));
  };
  const before=widths(p),after=widths(q);assert.ok(Math.max(...before)-Math.min(...before)>5);assert.ok(Math.max(...after)-Math.min(...after)<1);
});
