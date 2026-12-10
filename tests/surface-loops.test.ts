import test from 'node:test';
import {roundSurfacePolygon} from '../src/core/surface-rounding.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createProject,createHatchbackProject,parseProject,readProject,serializeProject} from '../src/core/project.ts';
import {createSurfaceLoop,loopPolygon,surfaceLoopCurve,insertSurfaceCorner,removeSurfaceCorners} from '../src/core/surface-loops.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {canonicalUV} from '../src/core/surface-cuts.ts';
import {autoSideWindows} from '../src/core/auto-windows.ts';
import * as History from '../src/core/history.ts';
import {createLMHProject} from '../src/core/lmh-preset.ts';
const glass=()=>createSurfaceLoop([[.4,1.2],[.6,1.2],[.6,1.8],[.4,1.8]],'window','Janela','glass',true);
const door=()=>createSurfaceLoop([[.35,1.05],[.65,1.05],[.65,4.1],[.35,4.1]],'panel','Porta','door',true);
function base(){const p=createProject();p.wheelArches.enabled=false;return p;}
test('contornos persistem sem modificar arquivos antigos e participam do histórico',()=>{
 const p=base(),next=parseProject({...p,surfaceLoops:[glass(),door()]});assert.deepEqual(readProject(serializeProject(next)),next);assert.equal(readProject(serializeProject(p)).surfaceLoops,undefined);
 const h=History.change(History.history(p),next);assert.deepEqual(History.undo(h).present,p);assert.deepEqual(History.redo(History.undo(h)).present,next);
});
test('desenho rejeita laços cruzados, sobreposição e espelhamento através do centro',()=>{
 assert.throws(()=>createSurfaceLoop([[.3,1],[.6,2],[.3,2],[.6,1]],'window','Inválido','bad'));
 assert.throws(()=>parseProject({...base(),surfaceLoops:[glass(),{...glass(),id:'other'}]}),/sobrepor/);
 assert.throws(()=>createSurfaceLoop([[.3,-1],[.5,-1],[.5,1],[.3,1]],'window','Inválido','bad',true));
});
test('janela lateral por pontos produz vidro e vedação simétricos e fechados',()=>{
 const p={...base(),surfaceLoops:[glass()]},mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.ok(mesh.regions!.some(r=>r===2));assert.ok(mesh.regions!.some(r=>r===4));
 const vertices=new Set<number>();mesh.regions!.forEach((r,i)=>{if(r===4)mesh.indices.subarray(i*3,i*3+3).forEach(id=>vertices.add(id));});assert.ok([...vertices].some(id=>mesh.positions[id*3+2]>.1));assert.ok([...vertices].some(id=>mesh.positions[id*3+2]<-.1));
});
test('para-brisa atravessa a costura do teto com vidro contínuo e sem borracha no centro',()=>{
 const p={...base(),surfaceLoops:[createSurfaceLoop([[.3,-.8],[.42,-.8],[.42,.8],[.3,.8]],'window','Para-brisa','wind')]},mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
 let centerGlass=0,centerTrim=0;
 for(let i=0;i<mesh.indices.length;i+=3){const ids=Array.from(mesh.indices.subarray(i,i+3)),points=ids.map(id=>canonicalUV(mesh.uv[id*2],mesh.uv[id*2+1],mesh.ringSize));if(!points.every(([u,v])=>u>.33&&u<.39&&Math.abs(v)<.3))continue;if(mesh.regions![i/3]===4)centerGlass++;if(mesh.regions![i/3]===2)centerTrim++;}
 assert.ok(centerGlass>0);assert.equal(centerTrim,0);
});
test('porta extraída conserva seu vidro, fecha suas bordas e deixa encaixe fechado no body',()=>{
 const p={...base(),surfaceLoops:[door(),glass()]},mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.length,2);
 for(const part of mesh.parts!){assert.deepEqual(validateMesh(part.mesh),[]);assert.ok(part.mesh.regions!.some(r=>r===4));assert.ok(part.mesh.regions!.some(r=>r===1));}
 const hidden=buildMesh({...p,surfaceLoops:[{...door(),visible:false},glass()]});assert.deepEqual(validateMesh(hidden),[]);assert.equal(hidden.parts?.length??0,0);
 const off=buildMesh({...p,surfaceLoops:[{...door(),enabled:false},{...glass(),enabled:false}]});assert.deepEqual(off.positions,buildMesh(base()).positions);assert.deepEqual(off.indices,buildMesh(base()).indices);
});
test('para-brisa novo preserva janelas laterais de arquivos anteriores',()=>{
 const p=createHatchbackProject();p.sideWindows=autoSideWindows(p);const before=serializeProject(p);
 p.surfaceLoops=[createSurfaceLoop([[.31,-.65],[.41,-.65],[.41,.65],[.31,.65]],'window','Para-brisa','wind')];
 assert.deepEqual(validateMesh(buildMesh(p)),[]);assert.deepEqual(p.sideWindows,readProject(before).sideWindows);
});

test('painéis vizinhos podem compartilhar uma borda sem se sobrepor',()=>{
 const a=createSurfaceLoop([[.3,2],[.45,2],[.45,4],[.3,4]],'panel','Porta A','a');
 const b=createSurfaceLoop([[.45,2],[.6,2],[.6,4],[.45,4]],'panel','Porta B','b');
 const p=parseProject({...base(),surfaceLoops:[a,b]});const m=buildMesh(p);assert.deepEqual(validateMesh(m),[]);assert.equal(m.parts?.length,2);
});

test('recortes e painéis preservam as caixas de roda ativas',()=>{
 const p=createProject();p.surfaceLoops=[door(),glass(),createSurfaceLoop([[.3,-.8],[.42,-.8],[.42,.8],[.3,.8]],'window','Para-brisa','wind')];
 const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.length,2);
});

test('capô e porta-malas cruzam o centro como peças fechadas',()=>{
 const p=base();p.surfaceLoops=[
  createSurfaceLoop([[.08,-2],[.24,-2],[.24,2],[.08,2]],'panel','Capô','hood'),
  createSurfaceLoop([[.76,-2],[.92,-2],[.92,2],[.76,2]],'panel','Porta-malas','trunk')];
 const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.length,2);
 for(const part of mesh.parts!)assert.deepEqual(validateMesh(part.mesh),[]);
});

test('LMH aceita para-brisa por pontos junto das janelas existentes',()=>{
 const p=createLMHProject();p.surfaceLoops=[createSurfaceLoop([[.31,-.65],[.38,-.65],[.38,.65],[.31,.65]],'window','Para-brisa','wind')];
 assert.deepEqual(validateMesh(buildMesh(p)),[]);
});


test('metade do para-brisa gera contorno único simétrico e mantém a autoria da metade',()=>{
 const window=createSurfaceLoop([[.3,0],[.31,.7],[.41,.8],[.42,0]],'window','Para-brisa','half',false,true);
 assert.equal(window.centerSymmetry,true);assert.equal(window.contour.knots.length,5);
 const poly=loopPolygon(window);for(const [u,v] of poly)assert.ok(poly.some(([a,b])=>Math.abs(a-u)<1e-8&&Math.abs(b+v)<1e-8));
 const p=parseProject({...base(),surfaceLoops:[window]});assert.deepEqual(readProject(serializeProject(p)),p);assert.deepEqual(validateMesh(buildMesh(p)),[]);
 const complete=surfaceLoopCurve(window);assert.equal(complete.knots.length,7);
});

test('porta desenhada sobre vidro anterior conserva peças fechadas nos dois lados',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/panel-door-cut.caebody',import.meta.url),'utf8'));
 const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.filter(p=>p.id.startsWith('panel-')).length,2);
 for(const part of mesh.parts??[])assert.deepEqual(validateMesh(part.mesh),[]);
});


test('editar meio para-brisa não extrai sua vedação junto das portas laterais',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/panel-windshield-seam.caebody',import.meta.url),'utf8'));
 const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
 for(const part of mesh.parts??[]){assert.deepEqual(validateMesh(part.mesh),[]);for(let id=0;id<part.mesh.positions.length/3;id++)assert.ok(Math.abs(part.mesh.positions[id*3+2])>.1,'Porta não deve conter fragmentos da costura central.');}
});


test('raio físico por canto preserva tangência, canto reto e limites locais',()=>{
 const sample=([u,v]:[number,number])=>[u*1000,v*1000,0],points:[number,number][]=[[0,0],[1,0],[1,.5],[0,.5]];
 const result=roundSurfacePolygon(points,[50,0,100,20],sample);
 assert.ok(Math.abs(result.polygon[0][1]-.05)<1e-9);assert.ok(result.polygon.some(([u,v])=>Math.abs(u-.05)<1e-9&&Math.abs(v)<1e-9));assert.ok(result.polygon.some(([u,v])=>u===1&&v===0));assert.deepEqual(result.effectiveRadii,[50,0,100,20]);
 const limited=roundSurfacePolygon(points,[1000,1000,1000,1000],sample);assert.ok(limited.effectiveRadii.every(r=>r<=225.000001));
});

test('raios individuais persistem e rejeitam listas inconsistentes',()=>{
 const p=base(),loop=glass();assert.deepEqual(loop.cornerRadii,[18,18,18,18]);loop.cornerRadii=[30,0,60,12];p.surfaceLoops=[loop];assert.deepEqual(readProject(serializeProject(p)).surfaceLoops?.[0].cornerRadii,loop.cornerRadii);assert.deepEqual(validateMesh(buildMesh(p)),[]);
 assert.throws(()=>parseProject({...p,surfaceLoops:[{...loop,cornerRadii:[10]}]}));assert.throws(()=>parseProject({...p,surfaceLoops:[{...loop,cornerRadii:[-1,0,0,0]}]}));
});


test('inserir e excluir cantos conserva raios e protege a simetria central',()=>{
 const original=glass(),inserted=insertSurfaceCorner(original,1);assert.equal(inserted.contour.knots.length,6);assert.deepEqual(inserted.cornerRadii,[18,18,18,18,18]);
 assert.deepEqual(removeSurfaceCorners(inserted,[2]).cornerRadii,original.cornerRadii);assert.deepEqual(removeSurfaceCorners(inserted,[2]).contour,original.contour);
 const wind=createSurfaceLoop([[.29,0],[.29,.7],[.4,.7],[.4,0]],'window','Para-brisa','wind',false,true);
 assert.throws(()=>removeSurfaceCorners(wind,[0]));assert.throws(()=>insertSurfaceCorner(wind,3));assert.deepEqual(validateMesh(buildMesh(parseProject({...base(),surfaceLoops:[wind]}))),[]);
});


test('vedação arredondada convertida cruza a porta sem junções T nem fragmentos',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/panel-rounded-windows.caebody',import.meta.url),'utf8'));
 const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.length,2);
 for(const part of mesh.parts??[])assert.deepEqual(validateMesh(part.mesh),[]);
});


test('refino da porta com muitos pontos conserva espessura fechada e orientação',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/panel-rounded-windows.caebody',import.meta.url),'utf8'));
 for(const loop of p.surfaceLoops!)loop.cornerRadii=loop.contour.knots.slice(0,-1).map(()=>loop.kind==='window'?loop.width*2:24);
 const mesh=buildMesh(parseProject(p));assert.deepEqual(validateMesh(mesh),[]);
 for(const part of mesh.parts??[]){const edges=new Map<string,number>(),ids=part.mesh.indices;
  for(let i=0;i<ids.length;i+=3)for(let j=0;j<3;j++){const a=ids[i+j],b=ids[i+(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`;edges.set(key,(edges.get(key)??0)+(a<b?1:-1));}
  assert.ok([...edges.values()].every(n=>n===0),'Faces vizinhas precisam ter orientação consistente.');
 }
});

test('capô e porta-malas simétricos usam meia autoria e geram uma peça central fechada',()=>{
 for(const [name,start,end]of [['Capô',.06,.2],['Porta-malas',.8,.94]] as const){
  const p=base(),loop=createSurfaceLoop([[start,0],[start,.7],[end,.7],[end,0]],'panel',name,name,false,true);p.surfaceLoops=[loop];
  assert.equal(loop.contour.knots.length,5);assert.equal(loop.centerSymmetry,true);assert.equal(loop.mirror,false);
  const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.length,1);
  const points=mesh.parts![0].mesh.positions;assert.ok(points.some((v,i)=>i%3===2&&v>.1));assert.ok(points.some((v,i)=>i%3===2&&v<-.1));
  assert.deepEqual(readProject(serializeProject(p)),p);
 }
});

test('estudo com portas e dois para-brisas densos compartilha a costura central sem lascas',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/panel-rear-windshield.caebody',import.meta.url),'utf8')),before=serializeProject(p),mesh=buildMesh(p);
 assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.parts?.length,2);assert.equal(serializeProject(p),before);
 for(const part of mesh.parts??[])assert.deepEqual(validateMesh(part.mesh),[]);
});
