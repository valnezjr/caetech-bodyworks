import test from 'node:test';
import assert from 'node:assert/strict';
import {createBodyPreset} from '../src/core/body-presets.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {surfacePoint} from '../src/core/surface-loops.ts';
import {canvasPaths} from '../src/core/canvas-edit.ts';
import {convexPieces,pointInPolygon,polygonArea} from '../src/core/polygon.ts';
import type {Point2} from '../src/core/polygon.ts';
import {readProject,serializeProject} from '../src/core/project.ts';

test('nariz LMH tem profundidade curva própria e cabine avançada em relação à cauda',()=>{
 const p=createBodyPreset('lmh'),paths=canvasPaths(p,{layer:'macro',kind:'design',line:'roof-edge',volume:'front',parameter:'roof',section:p.sections[0].id,character:''});
 const front=paths.find(path=>path.end==='front')!,rear=paths.find(path=>path.end==='rear')!;
 const nose=front.point(0)[0]-front.point(.5)[0],tail=rear.point(.5)[0]-rear.point(0)[0];
 assert.ok(nose>70);assert.ok(nose>tail*2);
 assert.ok(p.sections.reduce((a,b)=>a.roof>b.roof?a:b).t<.45);
});
test('vidros LMH pertencem à cabine e preservam a autoria na ida e volta',()=>{
 const p=createBodyPreset('lmh');assert.equal(p.sideWindows?.enabled,true);
 assert.equal(p.surfaceLoops?.length,1);
 for(const loop of p.surfaceLoops!){
  assert.equal(loop.kind,'window');
  for(const k of loop.contour.knots){assert.ok(k.value[0]>=.265&&k.value[0]<=.58);assert.ok(Math.abs(k.value[1])<2);}
  assert.deepEqual(loop.contour.knots[0].value,loop.contour.knots.at(-1)!.value);
 }
 assert.deepEqual(readProject(serializeProject(p)),p);
});
test('união das partes convexas conserva área e recortes côncavos sem cortes internos redundantes',()=>{
 const polygon:Point2[]=[[0,0],[1,0],[1,1],[.7,1],[.7,.3],[.3,.3],[.3,1],[0,1]];
 const parts=convexPieces(polygon);assert.ok(parts.length<polygon.length-2);
 assert.ok(Math.abs(parts.reduce((sum,p)=>sum+polygonArea(p),0)-polygonArea(polygon))<1e-12);
 for(const p of parts)assert.equal(convexPieces(p).length,1);
 for(let x=.025;x<1;x+=.05)for(let y=.025;y<1;y+=.05)assert.equal(parts.some(p=>pointInPolygon([x,y],p)),pointInPolygon([x,y],polygon));
});
test('LMH com nariz curvo e vedação física gera malha fechada e simétrica',()=>{
 const p=createBodyPreset('lmh'),mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
 assert.ok(mesh.regions!.some(r=>r===2));assert.ok(mesh.regions!.some(r=>r===4));
});

test('LMH mantém pontões largos, canopy estreito e cristas sem vales profundos',()=>{
 const p=createBodyPreset('lmh');
 assert.ok(p.length>=4900&&p.length<=5100);assert.ok(p.wheelbase>=3000&&p.wheelbase<=3200);
 assert.ok(Math.max(...p.sections.map(s=>s.roof))>=1100);
 for(const s of p.sections){assert.ok(s.width>=1940);}
 for(const t of [.2,.82]){
  const inner=surfacePoint(p,[t,2]),outer=surfacePoint(p,[t,3]);
  assert.ok(outer[2]-inner[2]>=180,'crista com largura física');
  assert.ok(Math.abs(outer[1]-inner[1])<100,'sem vale excessivo junto ao para-lama');
 }
 const canopy=surfacePoint(p,[.425,1]);assert.ok(canopy[2]*2>=780);
});

test('cockpit tem centro sem bico e tangentes alinhadas entre teto e lateral',()=>{
 const p=createBodyPreset('lmh'),t=.425,e=1e-4;
 const center=surfacePoint(p,[t,0]),near=surfacePoint(p,[t,e]);
 assert.ok(Math.abs((near[1]-center[1])/(near[2]-center[2]))<.001,'tangente horizontal no centro');
 const a=surfacePoint(p,[t,1-e]),b=surfacePoint(p,[t,1]),c=surfacePoint(p,[t,1+e]);
 const left=b.map((v,i)=>v-a[i]),right=c.map((v,i)=>v-b[i]),length=Math.hypot(...left)*Math.hypot(...right);
 assert.ok(left.reduce((sum,v,i)=>sum+v*right[i],0)/length>.999,'teto e lateral sem quina na junção');
 const changed=structuredClone(p),section=changed.sections.find(s=>s.t===t)!;
 section.profileBezier![0].knots[0].outgoing[0]+=20;
 assert.ok(Math.abs(surfacePoint(changed,[t,.4])[1]-surfacePoint(p,[t,.4])[1])>1,'refino continua editável');
 assert.deepEqual(readProject(serializeProject(p)),p);
});
