import test from 'node:test';
import assert from 'node:assert/strict';
import {rebuildWindowFrames} from '../src/core/window-frame.ts';
import {validateMesh} from '../src/core/geometry.ts';
import type {MeshData} from '../src/core/geometry.ts';
import {createHatchbackProject} from '../src/core/project.ts';
import {autoSideWindows} from '../src/core/auto-windows.ts';
import {flattenWindowContour} from '../src/core/window-contours.ts';
import {evaluateBezier} from '../src/core/bezier.ts';
test('borda acompanha a curva com precisão também sem Refinar',()=>{
  const p=createHatchbackProject();p.sideWindows=autoSideWindows(p);
  for(const [id,curve] of Object.entries(p.sideWindows.contours!)){
    const poly=flattenWindowContour(curve,.00025,5);
    for(let i=0;i<2000;i++){
      const q=evaluateBezier(curve,i/2000);
      const distance=Math.min(...poly.map((a,j)=>{
        const b=poly[(j+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/(dx*dx+dy*dy)));
        return Math.hypot(q[0]-a[0]-t*dx,q[1]-a[1]-t*dy);
      }));
      assert.ok(distance<.0003,`erro de contorno ${distance}`);
    }
  }
});
test('vedação tem seção abaulada e mantém as bordas de chapa e vidro fechadas',()=>{
  const outer:[[number,number],[number,number],[number,number],[number,number]]=[[0,0],[1,0],[1,1],[0,1]],inner:typeof outer=[[.1,.1],[.9,.1],[.9,.9],[.1,.9]],body:typeof outer=[[-.2,-.2],[1.2,-.2],[1.2,1.2],[-.2,1.2]],positions:number[]=[],uv:number[]=[],indices:number[]=[],regions:number[]=[];
  for(const poly of [outer,inner,body])for(const q of poly){positions.push(q[0],q[1],1);uv.push(...q);}
  positions.push(.5,.5,1);uv.push(.5,.5);
  for(const q of body){positions.push(q[0],q[1],0);uv.push(...q);}positions.push(.5,.5,0);uv.push(.5,.5);
  const triangle=(a:number,b:number,c:number,region:number)=>{indices.push(a,b,c);regions.push(region);};
  const strip=(a:number,b:number,region:number)=>{for(let i=0;i<4;i++){const next=(i+1)%4;triangle(a+i,a+next,b+i,region);triangle(a+next,b+next,b+i,region);}};
  strip(0,4,2);strip(8,0,0);
  for(let i=0;i<4;i++){const next=(i+1)%4;triangle(4+i,4+next,12,4);triangle(8+i,13+i,8+next,0);triangle(8+next,13+i,13+next,0);triangle(13+next,13+i,17,0);}
  const source:MeshData={positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),regions:new Uint8Array(regions),ringSize:4,rings:2};
  assert.deepEqual(validateMesh(source),[]);
  const seal=rebuildWindowFrames(source,[{id:'window-trim-1-0',material:2,polygon:outer},{id:'window-glass-1-0',material:4,polygon:inner}]);
  assert.deepEqual(validateMesh(seal),[]);assert.ok(seal.positions.length>source.positions.length);
  assert.deepEqual(seal.positions.subarray(0,source.positions.length),source.positions,'vidro e chapa preservam os vértices originais');
  let peak=0;
  for(let i=source.positions.length/3;i<seal.positions.length/3;i++)peak=Math.max(peak,seal.positions[i*3+2]-1);
  assert.ok(peak>.001&&peak<=.00151,'a borracha deve ter volume arredondado real, limitado a 1,5 mm');
});

test('recorte interpola normais da chapa sem depender dos triângulos fragmentados',async()=>{
  const {partitionWindows}=await import('../src/core/window-partition.ts');
  const source:MeshData={positions:new Float32Array([0,0,0,1,0,0,0,1,0,1,1,1]),uv:new Float32Array([0,0,.4,0,0,.4,.4,.4]),indices:new Uint32Array([0,1,2,1,3,2]),ringSize:2,rings:2};
  const mesh=partitionWindows(source,[{material:3,polygon:[[.08,.04],[.32,.04],[.32,.36],[.08,.36]]}]);
  assert.ok(mesh.positions.length>source.positions.length);
  const n=mesh.bodyNormals!,shared=[-1/Math.sqrt(6),-1/Math.sqrt(6),2/Math.sqrt(6)];
  for(let id=4;id<mesh.positions.length/3;id++){
    const x=mesh.positions[id*3],y=mesh.positions[id*3+1],z=mesh.positions[id*3+2];
    if(Math.abs(z)>1e-7)continue;
    const expected=shared.map((v,k)=>(x+y)*v+(1-x-y)*(k===2?1:0));
    for(let k=0;k<3;k++)assert.ok(Math.abs(n[id*3+k]-expected[k])<1e-6,'normal interpolada da superfície original');
  }
});

test('normais da chapa sobrevivem ao rebaixo, vedação e soldagem',async()=>{
  const {buildMesh}=await import('../src/core/geometry.ts');
  const p=createHatchbackProject();p.sideWindows=autoSideWindows(p);
  const mesh=buildMesh(p),normals=mesh.bodyNormals!;
  assert.equal(normals.length,mesh.positions.length);
  for(let i=0;i<mesh.indices.length;i++)if([0,3].includes(mesh.regions![Math.floor(i/3)])){
    const id=mesh.indices[i],n=Array.from(normals.subarray(id*3,id*3+3));
    assert.ok(n.every(Number.isFinite)&&Math.hypot(...n)>.1,'chapa e colunas mantêm normais válidas');
  }
  assert.deepEqual(validateMesh(mesh),[]);
});
