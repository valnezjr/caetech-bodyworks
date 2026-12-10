import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,createHatchbackProject,readProject,serializeProject} from '../src/core/project.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {wheelDesign,withWheelDesign} from '../src/core/wheel-design.ts';
import {canvasPaths,canvasHandlePoint,moveCanvasPoints,moveCanvasHandle,densityProject} from '../src/core/canvas-edit.ts';
import type {CanvasTool} from '../src/core/canvas-edit.ts';
import {openingCurve} from '../src/core/wheel-canvas.ts';
import {evaluateBezier,emptyCurve} from '../src/core/bezier.ts';
import {partitionWindows} from '../src/core/window-partition.ts';
import type {MeshData} from '../src/core/geometry.ts';
import * as History from '../src/core/history.ts';
function project(){const p=createHatchbackProject(),d=wheelDesign(p,'front');d.fender={...d.fender,construction:'separate',enabled:true,followBody:true};return withWheelDesign(p,'front',d);}
function tool(p:ReturnType<typeof project>,mode:NonNullable<CanvasTool['wheelMode']>):CanvasTool{return {layer:'meso',kind:'wheel',wheelAxle:'front',wheelMode:mode,wheelSection:3,wheelSide:1,wheelMesh:buildMesh(p),volume:'front',parameter:'roof',line:'shoulder',section:p.sections[0].id,character:''};}
test('curva inicial da abertura circular aproxima o arco sem achatá-lo',()=>{
 const p=createProject(),d=wheelDesign(p,'front'),c=openingCurve(d);
 for(let i=0;i<=1000;i++){const u=i/1000,y=evaluateBezier(c,u)[0]*d.height/100,expected=d.height*Math.sqrt(Math.max(0,1-(2*u-1)**2));assert.ok(Math.abs(y-expected)<.3);}
});
test('abertura no modelo aceita pontos e alças e altera o recorte com histórico e arquivo',()=>{
 const p=project(),t=tool(p,'opening'),path=canvasPaths(p,t)[0],hit={path:0,knot:4},before=path.point(.5);
 const moved=moveCanvasPoints(p,t,[hit],[0,20,0]);assert.ok(moved.wheelArches.axles!.front!.cutoutBezier);
 const after=canvasPaths(moved,t)[0].point(.5);assert.ok(Math.abs(after[1]-before[1]-20)<.01);
 const oldHandle=canvasHandlePoint(moved,canvasPaths(moved,t)[0],4,'outgoing');
 const handled=moveCanvasHandle(moved,t,hit,'outgoing',[15,-8,0],true),newHandle=canvasHandlePoint(handled,canvasPaths(handled,t)[0],4,'outgoing');
 assert.ok(Math.abs(newHandle[0]-oldHandle[0]-15)<.01&&Math.abs(newHandle[1]-oldHandle[1]+8)<.01);
 const mesh=buildMesh(handled);assert.deepEqual(validateMesh(mesh),[]);assert.notDeepEqual(mesh.positions,buildMesh(p).positions);
 let h=History.history(p);h=History.begin(h);h=History.change(h,handled);h=History.commit(h);assert.deepEqual(History.undo(h).present,p);assert.deepEqual(History.redo(History.undo(h)).present,handled);assert.deepEqual(readProject(serializeProject(handled)),handled);
});
test('contorno e perfil no canvas pertencem à peça e preservam o body',()=>{
 for(const mode of ['contour','section'] as const){
  const p=project(),mesh=buildMesh(p),t={...tool(p,mode),wheelMesh:mesh},path=canvasPaths(p,t)[0],u=mode==='contour'?.5:.25,point=path.point(u),piece=mesh.parts![0].mesh;
  assert.ok(Array.from({length:piece.positions.length/3},(_,i)=>i).some(i=>Math.hypot(...point.map((v,j)=>v-piece.positions[i*3+j]*1000))<.002),'curva precisa estar sobre a peça');
  const index=1,next=moveCanvasPoints(p,t,[{path:0,knot:index}],mode==='contour'?[-10,0,0]:[0,0,10]);
  const edited=buildMesh(next);assert.deepEqual(validateMesh(edited),[]);assert.deepEqual(edited.positions,mesh.positions);assert.notDeepEqual(edited.parts![0].mesh.positions,piece.positions);
  const handled=moveCanvasHandle(next,t,{path:0,knot:index},'outgoing',mode==='contour'?[8,4,0]:[0,0,5],true);assert.deepEqual(validateMesh(buildMesh(handled)),[]);
  const refined=densityProject(handled,t,1);assert.deepEqual(readProject(serializeProject(refined)),refined);assert.deepEqual(validateMesh(buildMesh(refined)),[]);
 }
});
test('fender conformado acompanha curvatura ampla e conserva o encaixe antigo por ausência da opção',()=>{
 const p=project(),d=wheelDesign(p,'front'),legacy=withWheelDesign(p,'front',{...d,fender:{...d.fender,followBody:undefined}}),before=buildMesh(legacy),after=buildMesh(p);
 assert.deepEqual(after.positions,before.positions);assert.notDeepEqual(after.parts![0].mesh.positions,before.parts![0].mesh.positions);
 assert.deepEqual(validateMesh(after),[]);assert.equal(readProject(serializeProject(legacy)).wheelArches.axles!.front!.fender.followBody,undefined);
 const curve=emptyCurve([0,.25,.5,.75,1]);curve.knots[1].value[1]=-60;curve.knots[1].incoming[1]=-60;curve.knots[1].outgoing[1]=-60;
 const bent={...p,designBezier:{...p.designBezier,widest:curve}},piece=buildMesh(bent).parts![0].mesh;
 assert.notDeepEqual(piece.positions,after.parts![0].mesh.positions);
 for(const part of buildMesh(bent).parts??[])assert.deepEqual(validateMesh(part.mesh),[]);
});
test('recorte reaproveitado equivale ao recálculo completo e invalida mudanças UV',()=>{
 const source:MeshData={positions:new Float32Array([0,0,0,1,0,0,0,1,0,1,1,1]),uv:new Float32Array([0,0,.4,0,0,.4,.4,.4]),indices:new Uint32Array([0,1,2,1,3,2]),ringSize:2,rings:2},regions=[{material:3,polygon:[[.08,.04],[.32,.04],[.32,.36],[.08,.36]] as [number,number][]}];
 partitionWindows(source,regions);
 const changed={...source,positions:source.positions.map((v,i)=>i%3===2?v+.07*(i+1):v)},cached=partitionWindows(changed,regions),fresh=partitionWindows(changed,regions,false,false);
 assert.deepEqual(cached.indices,fresh.indices);assert.deepEqual(cached.uv,fresh.uv);assert.deepEqual(cached.regions,fresh.regions);
 for(let i=0;i<cached.positions.length;i++){assert.ok(Math.abs(cached.positions[i]-fresh.positions[i])<1e-7);assert.ok(Math.abs(cached.bodyNormals![i]-fresh.bodyNormals![i])<1e-7);}
 const shifted={...changed,uv:changed.uv.map((v,i)=>i%2===0?v+.01:v)};assert.deepEqual(partitionWindows(shifted,regions),partitionWindows(shifted,regions,false,false));
});
