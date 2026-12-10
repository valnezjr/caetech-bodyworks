import {roundSurfacePolygon} from './surface-rounding.ts';
import type {Project} from './project.ts';
import type {MeshData} from './geometry.ts';
import type {SurfaceLoop,SurfacePoint} from './surface-loops.ts';
import {loopPolygon,surfacePoint,surfaceCorners} from './surface-loops.ts';
import {pointInPolygon,polygonArea,simplePolygon} from './polygon.ts';
import {partitionWindows} from './window-partition.ts';
import {weldStoredVertices} from './mesh-weld.ts';
type V3=[number,number,number];
interface Instance {loop:SurfaceLoop;polygon:SurfacePoint[];inner:SurfacePoint[];material:number;side:number}
const length=(v:number[])=>Math.hypot(...v);
const unit=(v:number[]):V3=>{const n=length(v)||1;return v.map(x=>x/n) as V3;};
export function canonicalUV(u:number,v:number,ringSize:number):SurfacePoint{return [u,(v>.5?v-1:v)*ringSize/12];}
function half(poly:SurfacePoint[],side:number):SurfacePoint[]{
 const result:SurfacePoint[]=[];
 poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],inside=a[1]*side>=0;if(inside)result.push(a);if(a[1]*b[1]<0){const t=-a[1]/(b[1]-a[1]);result.push([a[0]+(b[0]-a[0])*t,0]);}});
 return result.filter((q,i)=>{const a=result[(i+result.length-1)%result.length];return Math.hypot(q[0]-a[0],q[1]-a[1])>1e-9;});
}
function inset(p:Project,poly:SurfacePoint[],width:number):SurfacePoint[]{
 const sign=polygonArea(poly)>0?1:-1;
 const lines=poly.map((a,i)=>{
  const b=poly[(i+1)%poly.length],q:SurfacePoint=[(a[0]+b[0])/2,(a[1]+b[1])/2],o=surfacePoint(p,q),du=surfacePoint(p,[q[0]+1e-5,q[1]]).map((v,j)=>(v-o[j])/1e-5),dv=surfacePoint(p,[q[0],q[1]+1e-5]).map((v,j)=>(v-o[j])/1e-5);
  const aa=du.reduce((s,v)=>s+v*v,0),ab=du.reduce((s,v,j)=>s+v*dv[j],0),bb=dv.reduce((s,v)=>s+v*v,0),det=aa*bb-ab*ab;
  if(det<1e-8)throw new Error('A superfície é muito estreita para este acabamento.');
  const x=-(b[1]-a[1])*sign,y=(b[0]-a[0])*sign,offset=width*Math.sqrt(Math.max(0,(bb*x*x-2*ab*x*y+aa*y*y)/det));
  return {x,y,c:x*a[0]+y*a[1]+offset};
 });
 const result=lines.map((b,i):SurfacePoint=>{const a=lines[(i+lines.length-1)%lines.length],d=a.x*b.y-b.x*a.y;return [(a.c*b.y-b.c*a.y)/d,(a.x*b.c-b.x*a.c)/d];});
 if(!simplePolygon(result)||result.some(q=>q.some(v=>!Number.isFinite(v))||!pointInPolygon(q,poly)))throw new Error('A moldura ou junta não cabe neste contorno. Afaste os pontos ou reduza sua largura.');
 return result;
}
// Duplicar apenas as coordenadas UV da costura do teto permite recortar um
// para-brisa inteiro, cruzando o centro, sem criar uma divisão no vidro.
function unwrap(mesh:MeshData):MeshData{
 const positions=Array.from(mesh.positions),uv=Array.from(mesh.uv),normals=mesh.bodyNormals?Array.from(mesh.bodyNormals):undefined,indices=Array.from(mesh.indices),copies=new Map<number,number>();
 for(let i=0;i<indices.length;i+=3){const ids=indices.slice(i,i+3),vs=ids.map(id=>uv[id*2+1]);if(Math.max(...vs)-Math.min(...vs)<=.5)continue;
  ids.forEach((id,j)=>{if(uv[id*2+1]>=.5)return;let copy=copies.get(id);if(copy===undefined){copy=positions.length/3;positions.push(...positions.slice(id*3,id*3+3));uv.push(uv[id*2],uv[id*2+1]+1);normals?.push(...normals.slice(id*3,id*3+3));copies.set(id,copy);}indices[i+j]=copy;});
 }
 return {...mesh,positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),...(normals?{bodyNormals:new Float32Array(normals)}:{})};
}
// Os dois lados da carta UV recortam a mesma aresta física do teto.
// Propagar todos os nós dessa aresta evita junções T antes de criar a vedação.
function alignRoofSeam(mesh:MeshData,source:MeshData):MeshData{
 const seam=Array.from({length:source.positions.length/3},(_,i)=>i).filter(i=>Math.abs(source.positions[i*3+2])<1e-9&&(source.uv[i*2+1]<1e-7||source.uv[i*2+1]>1-1e-7)).sort((a,b)=>source.uv[a*2]-source.uv[b*2]).filter((id,i,all)=>!i||source.uv[id*2]-source.uv[all[i-1]*2]>1e-8);
 if(seam.length<2)return mesh;const positions=mesh.positions.slice(),uv=mesh.uv.slice(),aligned:number[]=[],bodyNormals=mesh.bodyNormals?.slice();
 for(let id=0;id<positions.length/3;id++){
  const v=uv[id*2+1];if(Math.abs(positions[id*3+2])>5e-5||Math.min(Math.abs(v),Math.abs(1-v))>1e-5)continue;
  const u=uv[id*2];let k=0;while(k<seam.length-2&&source.uv[seam[k+1]*2]<u)k++;const a=seam[k],b=seam[k+1],t=Math.max(0,Math.min(1,(u-source.uv[a*2])/(source.uv[b*2]-source.uv[a*2])));
  for(let j=0;j<2;j++)positions[id*3+j]=source.positions[a*3+j]+(source.positions[b*3+j]-source.positions[a*3+j])*t;
  positions[id*3+2]=0;uv[id*2+1]=v>.5?1:0;aligned.push(id);if(bodyNormals)bodyNormals[id*3+2]=0;
 }
 // As duas cartas UV compartilham uma única costura física. Agrupar os
 // nós numéricos dentro de 0,05 mm evita agulhas menores que a tolerância
 // do arredondamento, sem soldar faixas vizinhas fora dessa costura.
 aligned.sort((a,b)=>uv[a*2]-uv[b*2]);let anchor=aligned[0];
 for(const id of aligned){if(Math.hypot(positions[id*3]-positions[anchor*3],positions[id*3+1]-positions[anchor*3+1])>=5e-5){anchor=id;continue;}positions[id*3]=positions[anchor*3];positions[id*3+1]=positions[anchor*3+1];uv[id*2]=uv[anchor*2];}
 return {...mesh,positions,uv,...(bodyNormals?{bodyNormals}:{})};
}
function stitchRoof(mesh:MeshData):MeshData{
 const seam=Array.from({length:mesh.positions.length/3},(_,i)=>i).filter(i=>Math.abs(mesh.positions[i*3+2])<1e-9&&(mesh.uv[i*2+1]<1e-7||mesh.uv[i*2+1]>1-1e-7)),indices:number[]=[],regions:number[]=[];
 for(let face=0;face<mesh.indices.length/3;face++){
  const ids=Array.from(mesh.indices.subarray(face*3,face*3+3));let done=false;
  for(let k=0;k<3;k++){const a=ids[k],b=ids[(k+1)%3],c=ids[(k+2)%3];if(Math.abs(mesh.positions[a*3+2])>1e-9||Math.abs(mesh.positions[b*3+2])>1e-9)continue;
   const d=[0,1,2].map(j=>mesh.positions[b*3+j]-mesh.positions[a*3+j]),squared=d.reduce((s,v)=>s+v*v,0);if(squared<1e-18)continue;
   const extra=seam.filter(i=>i!==a&&i!==b).map(i=>{const t=d.reduce((s,v,j)=>s+v*(mesh.positions[i*3+j]-mesh.positions[a*3+j]),0)/squared;return {i,t,error:Math.hypot(...d.map((v,j)=>mesh.positions[i*3+j]-mesh.positions[a*3+j]-v*t))};}).filter(q=>q.t>1e-8&&q.t<1-1e-8&&q.error<1e-7).sort((a,b)=>a.t-b.t);
   if(!extra.length)continue;const path=[a,...extra.map(q=>q.i),b];for(let j=0;j<path.length-1;j++){indices.push(path[j],path[j+1],c);regions.push(mesh.regions![face]);}done=true;break;
  }
  if(!done){indices.push(...ids);regions.push(mesh.regions![face]);}
 }
 return {...mesh,indices:new Uint32Array(indices),regions:new Uint8Array(regions)};
}
function meshNormals(mesh:MeshData):V3[]{
 const values=Array.from({length:mesh.positions.length/3},():V3=>[0,0,0]);
 for(let i=0;i<mesh.indices.length;i+=3){const ids=Array.from(mesh.indices.subarray(i,i+3)),[a,b,c]=ids.map(id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];ids.forEach(id=>n.forEach((v,j)=>values[id][j]+=v));}
 return values.map((v,id)=>{const n=mesh.bodyNormals?.subarray(id*3,id*3+3);return unit(n&&length(Array.from(n))>.1?Array.from(n):v);});
}
function distance(q:V3,poly:V3[]):number{
 return Math.min(...poly.map((a,i)=>{const b=poly[(i+1)%poly.length],d=b.map((v,j)=>v-a[j]),t=Math.max(0,Math.min(1,d.reduce((s,v,j)=>s+v*(q[j]-a[j]),0)/(d.reduce((s,v)=>s+v*v,0)||1)));return length(a.map((v,j)=>q[j]-v-d[j]*t));}));
}
function glazing(mesh:MeshData,p:Project,windows:Instance[]):MeshData{
 if(!windows.length)return mesh;
 const normals=meshNormals(mesh),positions=Array.from(mesh.positions),uv=Array.from(mesh.uv),members=Array.from({length:positions.length/3},()=>new Set<number>()),levels=new Map<number,{t:number;window:Instance}>();
 mesh.indices.forEach((id,i)=>members[id].add(mesh.regions![Math.floor(i/3)]));
 const worlds=windows.map(window=>({window,outer:window.polygon.map(q=>surfacePoint(p,q).map(v=>v/1000) as V3),inner:window.inner.map(q=>surfacePoint(p,q).map(v=>v/1000) as V3)}));
 members.forEach((materials,id)=>{
  const glass=windows.find(w=>materials.has(w.material));
  if(glass)levels.set(id,{t:1,window:glass});
  if(!materials.has(2))return;
  const point=positions.slice(id*3,id*3+3) as V3,nearest=worlds.map(w=>({...w,d:distance(point,w.outer)})).sort((a,b)=>a.d-b.d)[0];
  const outer=[...materials].some(m=>m!==2&&!windows.some(w=>w.material===m));
  levels.set(id,{t:glass?1:outer?0:nearest.d/(nearest.d+distance(point,nearest.inner)||1),window:glass??nearest.window});
 });
 interface Vertex{id:number;t:number;edge?:[number,number]}
 const indices:number[]=[],regions:number[]=[],cache=new Map<string,number>(),edgeCuts=new Map<string,{id:number;weight:number}[]>();
 const point=(a:number,b:number,t:number):Vertex=>{
  if(a>b)[a,b]=[b,a];const key=`${a}:${b}:${t}`;let id=cache.get(key);
  if(id===undefined){const first=levels.get(a)!,last=levels.get(b)!,q=(t-first.t)/(last.t-first.t);id=positions.length/3;positions.push(...[0,1,2].map(j=>positions[a*3+j]+(positions[b*3+j]-positions[a*3+j])*q));const av=uv[a*2+1],bv=uv[b*2+1],wrap=Math.abs(av-bv)>.5,va=wrap&&av<.5?av+1:av,vb=wrap&&bv<.5?bv+1:bv;uv.push(uv[a*2]+(uv[b*2]-uv[a*2])*q,(va+(vb-va)*q)%1);normals.push(unit(normals[a].map((v,j)=>v+(normals[b][j]-v)*q)));levels.set(id,{t,window:first.window});cache.set(key,id);const edge=`${a}:${b}`;edgeCuts.set(edge,[...(edgeCuts.get(edge)??[]),{id,weight:q}]);}return {id,t,edge:[a,b]};
 };
 for(let i=0;i<mesh.indices.length;i+=3){const material=mesh.regions![i/3],ids=Array.from(mesh.indices.subarray(i,i+3));if(material!==2){indices.push(...ids);regions.push(material);continue;}
  let polygons:Vertex[][]=[ids.map(id=>({id,t:levels.get(id)!.t}))];
  for(const level of [.25,.5,.75]){const next:Vertex[][]=[];for(const poly of polygons){if(poly.every(v=>v.t<=level)||poly.every(v=>v.t>=level)){next.push(poly);continue;}const low:Vertex[]=[],high:Vertex[]=[];
    poly.forEach((a,j)=>{const b=poly[(j+1)%poly.length];if(a.t<=level)low.push(a);if(a.t>=level)high.push(a);if(a.t<level&&b.t>level||a.t>level&&b.t<level){const edge=a.edge&&(!b.edge&&a.edge.includes(b.id)||b.edge&&a.edge[0]===b.edge[0]&&a.edge[1]===b.edge[1])?a.edge:b.edge&&!a.edge&&b.edge.includes(a.id)?b.edge:[a.id,b.id] as [number,number];const v=point(...edge,level);low.push(v);high.push(v);}});
    if(low.length>=3)next.push(low);if(high.length>=3)next.push(high);
   }polygons=next;}
  for(const poly of polygons)for(let j=1;j<poly.length-1;j++){indices.push(poly[0].id,poly[j].id,poly[j+1].id);regions.push(2);}
 }
 for(const [id,{t,window}] of levels){const offset=(-window.loop.depth*t+Math.min(1.2,window.loop.width*.12)*Math.sin(Math.PI*t)**2)/1000;normals[id].forEach((n,j)=>positions[id*3+j]+=n*offset);}
 // Propagar as subdivisões da vedação às faces vizinhas, inclusive caixas e vidro.
 const conforming:number[]=[],materials:number[]=[];
 for(let i=0;i<indices.length;i+=3){const triangle=indices.slice(i,i+3),dense:number[]=[];
  triangle.forEach((a,j)=>{const b=triangle[(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`;dense.push(a);dense.push(...(edgeCuts.get(key)??[]).map(q=>({...q,t:a<b?q.weight:1-q.weight})).filter(q=>q.t>1e-8&&q.t<1-1e-8).sort((a,b)=>a.t-b.t).map(q=>q.id));});
  if(dense.length===3){conforming.push(...triangle);materials.push(regions[i/3]);continue;}
  const center=positions.length/3;positions.push(...[0,1,2].map(j=>dense.reduce((s,id)=>s+positions[id*3+j]/dense.length,0)));normals.push(unit([0,1,2].map(j=>dense.reduce((s,id)=>s+normals[id][j]/dense.length,0))));const vs=dense.map(id=>uv[id*2+1]),wrap=Math.max(...vs)-Math.min(...vs)>.5;uv.push(dense.reduce((s,id)=>s+uv[id*2]/dense.length,0),(vs.reduce((s,v)=>s+(wrap&&v<.5?v+1:v)/dense.length,0))%1);
  for(let j=0;j<dense.length;j++){conforming.push(center,dense[j],dense[(j+1)%dense.length]);materials.push(regions[i/3]);}
 }
 return {...mesh,positions:new Float32Array(positions),uv:new Float32Array(uv),bodyNormals:new Float32Array(normals.flat()),indices:new Uint32Array(conforming),regions:new Uint8Array(materials.map(r=>windows.some(w=>w.material===r)?4:r))};
}
function stabilize(mesh:MeshData):MeshData{
 const parent=Array.from({length:mesh.positions.length/3},(_,i)=>i),root=(id:number):number=>{while(parent[id]!==id){parent[id]=parent[parent[id]];id=parent[id];}return id;};
 const vector=(ids:number[])=>{const [a,b,c]=ids.map(id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];};
 let altered=false;let faces=Array.from(mesh.indices),materials=Array.from(mesh.regions!);
 for(let pass=0;pass<32;pass++){
  let changed=false;
  const key=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;let adjacency:Map<string,number[]>|undefined;
  const neighbors=()=>{if(!adjacency){adjacency=new Map();for(let face=0;face<faces.length;face+=3){const ids=faces.slice(face,face+3).map(root);ids.forEach((a,j)=>{const k=key(a,ids[(j+1)%3]);adjacency!.set(k,[...(adjacency!.get(k)??[]),face]);});}}return adjacency;};
  for(let i=0;i<faces.length;i+=3){const ids=faces.slice(i,i+3).map(root);if(new Set(ids).size<3)continue;
   const [a,b,c]=ids.map(id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]);
   if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>=1e-10)continue;
   const edges=ids.map((a,j)=>({a,b:ids[(j+1)%3],length:Math.hypot(...[0,1,2].map(k=>mesh.positions[a*3+k]-mesh.positions[ids[(j+1)%3]*3+k]))})).sort((a,b)=>a.length-b.length);
   if(edges[0].length<=.00025){parent[edges[0].b]=edges[0].a;changed=true;continue;}
   // Trocar a diagonal da lasca mantém os pontos e a largura da junta intactos.
   {const longest=edges.at(-1)!,a=longest.a,b=longest.b,c=ids.find(id=>id!==a&&id!==b)!,other=(neighbors().get(key(a,b))??[]).find(face=>face!==i&&materials[face/3]===materials[i/3]);
   if(other===undefined)continue;const adjacent=faces.slice(other,other+3).map(root),d=adjacent.find(id=>id!==a&&id!==b);if(d===undefined||d===c||neighbors().has(key(c,d)))continue;
   const first=[c,a,d],second=[c,d,b],normal=vector(adjacent),n1=vector(first),n2=vector(second);
   if(length(n1)<1e-10||length(n2)<1e-10||n1.reduce((s,v,j)=>s+v*normal[j],0)<=0||n2.reduce((s,v,j)=>s+v*normal[j],0)<=0)continue;
   faces.splice(i,3,...first);faces.splice(other,3,...second);changed=true;break;}
  }
  if(!changed)break;altered=true;
  const indices:number[]=[],regions:number[]=[];for(let i=0;i<faces.length;i+=3){const ids=faces.slice(i,i+3).map(root);if(new Set(ids).size===3){indices.push(...ids);regions.push(materials[i/3]);}}faces=indices;materials=regions;
 }
 return altered?{...mesh,indices:new Uint32Array(faces),regions:new Uint8Array(materials)}:mesh;
}
function centroid(mesh:MeshData,ids:number[]):SurfacePoint{
 const values=ids.map(id=>mesh.uv[id*2+1]),wrap=Math.max(...values)-Math.min(...values)>.5;
 return canonicalUV(ids.reduce((s,id)=>s+mesh.uv[id*2]/3,0),(values.reduce((s,v)=>s+(wrap&&v<.5?v+1:v)/3,0))%1,mesh.ringSize);
}
function conformOpenEdges(mesh:MeshData,tolerance=1e-7):MeshData{
 const edges=new Map<string,{a:number;b:number;count:number}>();
 for(let i=0;i<mesh.indices.length;i+=3)for(let j=0;j<3;j++){const a=mesh.indices[i+j],b=mesh.indices[i+(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`,edge=edges.get(key);if(edge)edge.count++;else edges.set(key,{a,b,count:1});}
 const boundary=[...edges.values()].filter(e=>e.count===1);if(!boundary.length)return mesh;let changed=false;const vertices=[...new Set(boundary.flatMap(e=>[e.a,e.b]))],indices:number[]=[],regions:number[]=[];
 for(let i=0;i<mesh.indices.length;i+=3){const ids=Array.from(mesh.indices.subarray(i,i+3));let split=false;
  for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3],c=ids[(j+2)%3],key=a<b?`${a}:${b}`:`${b}:${a}`;if(edges.get(key)?.count!==1)continue;const d=[0,1,2].map(k=>mesh.positions[b*3+k]-mesh.positions[a*3+k]),length=d.reduce((s,v)=>s+v*v,0);if(length<1e-18)continue;
   const extra=vertices.filter(id=>id!==a&&id!==b).map(id=>{const t=d.reduce((s,v,k)=>s+v*(mesh.positions[id*3+k]-mesh.positions[a*3+k]),0)/length;return {id,t,distance:Math.hypot(...d.map((v,k)=>mesh.positions[id*3+k]-mesh.positions[a*3+k]-v*t))};}).filter(q=>q.t>1e-7&&q.t<1-1e-7&&q.distance<tolerance).sort((a,b)=>a.t-b.t);
   if(!extra.length)continue;const line=[a,...extra.map(q=>q.id),b];for(let k=0;k<line.length-1;k++){indices.push(line[k],line[k+1],c);regions.push(mesh.regions![i/3]);}split=true;changed=true;break;
  }if(!split){indices.push(...ids);regions.push(mesh.regions![i/3]);}
 }
 return changed?{...mesh,indices:new Uint32Array(indices),regions:new Uint8Array(regions)}:mesh;
}
function removeOverlapSlivers(mesh:MeshData):MeshData{
 const counts=new Map<string,number>(),key=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
 for(let i=0;i<mesh.indices.length;i+=3)for(let j=0;j<3;j++){const k=key(mesh.indices[i+j],mesh.indices[i+(j+1)%3]);counts.set(k,(counts.get(k)??0)+1);}
 const indices:number[]=[],regions:number[]=[];let changed=false;
 for(let i=0;i<mesh.indices.length;i+=3){const ids=Array.from(mesh.indices.subarray(i,i+3)),points=ids.map(id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),[a,b,c]=points,u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]),longest=Math.max(...points.map((q,j)=>Math.hypot(...q.map((v,k)=>v-points[(j+1)%3][k]))));
  if(ids.some((a,j)=>(counts.get(key(a,ids[(j+1)%3]))??0)>2)&&area/(longest||1)<1e-7){changed=true;continue;}indices.push(...ids);regions.push(mesh.regions?.[i/3]??0);
 }
 return changed?{...mesh,indices:new Uint32Array(indices),regions:new Uint8Array(regions)}:mesh;
}
function finishCutTopology(mesh:MeshData,tolerance=1e-7):MeshData{
 for(let pass=0;pass<3;pass++){mesh=stabilize(removeOverlapSlivers(mesh));const next=conformOpenEdges(mesh,tolerance);if(next===mesh)return mesh;mesh=next;}
 return stabilize(mesh);
}
function panelPart(mesh:MeshData,faces:number[],normals:V3[]):MeshData{
 const mapping=new Map<number,number>();let positions:number[]=[],uv:number[]=[],author:number[]=[],indices:number[]=[],regions:number[]=[];const edges=new Map<string,{a:number;b:number;count:number}>();
 const vertex=(source:number)=>{let id=mapping.get(source);if(id===undefined){id=positions.length/3;mapping.set(source,id);positions.push(...mesh.positions.subarray(source*3,source*3+3));uv.push(...mesh.uv.subarray(source*2,source*2+2));author.push(...normals[source]);}return id;};
 for(const face of faces){const ids=Array.from(mesh.indices.subarray(face*3,face*3+3),vertex);indices.push(...ids);regions.push(mesh.regions![face]===250?2:mesh.regions![face]>=128?0:mesh.regions![face]);ids.forEach((a,i)=>{const b=ids[(i+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`,edge=edges.get(key);if(edge)edge.count++;else edges.set(key,{a,b,count:1});});}
 const skin=weldStoredVertices(stabilize({positions:new Float32Array(positions),uv:new Float32Array(uv),bodyNormals:new Float32Array(author),indices:new Uint32Array(indices),regions:new Uint8Array(regions),ringSize:0,rings:0}),1e-6);
 positions=Array.from(skin.positions);uv=Array.from(skin.uv);author=Array.from(skin.bodyNormals!);indices=Array.from(skin.indices);regions=Array.from(skin.regions!);
 // Separar leques que se tocam só num vértice antes de fechar a espessura.
 const sourceCount=positions.length/3,incident=Array.from({length:sourceCount},()=>[] as number[]);for(let i=0;i<indices.length;i+=3)for(const id of indices.slice(i,i+3))incident[id].push(i);
 for(let id=0;id<sourceCount;id++){const pending=new Set(incident[id]);let first=true;
  while(pending.size){const seed=pending.values().next().value!,fan:number[]=[],queue=[seed];pending.delete(seed);
   while(queue.length){const face=queue.pop()!;fan.push(face);const others=indices.slice(face,face+3).filter(v=>v!==id);for(const other of [...pending])if(indices.slice(other,other+3).some(v=>v!==id&&others.includes(v))){pending.delete(other);queue.push(other);}}
   if(first){first=false;continue;}const copy=positions.length/3;positions.push(...positions.slice(id*3,id*3+3));uv.push(...uv.slice(id*2,id*2+2));author.push(...author.slice(id*3,id*3+3));for(const face of fan)for(let k=0;k<3;k++)if(indices[face+k]===id)indices[face+k]=copy;
  }
 }
 edges.clear();for(let i=0;i<indices.length;i+=3){const ids=indices.slice(i,i+3);ids.forEach((a,j)=>{const b=ids[(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`,edge=edges.get(key);if(edge)edge.count++;else edges.set(key,{a,b,count:1});});}
 const count=positions.length/3,front=indices.slice();
 for(let id=0;id<count;id++){positions.push(...[0,1,2].map(j=>positions[id*3+j]-author[id*3+j]*.002));uv.push(uv[id*2],uv[id*2+1]);author.push(-author[id*3],-author[id*3+1],-author[id*3+2]);}
 for(let i=0;i<front.length;i+=3){indices.push(front[i]+count,front[i+2]+count,front[i+1]+count);regions.push(1);}
 for(const {a,b,count:uses} of edges.values())if(uses===1){indices.push(a,b+count,b,a,a+count,b+count);regions.push(1,1);}
 return {positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),regions:new Uint8Array(regions),bodyNormals:new Float32Array(author),...(mesh.glassPlanes?{glassPlanes:mesh.glassPlanes}:{}),ringSize:0,rings:0};
}
function cutPolygons(p:Project,loop:SurfaceLoop){
 if(!loop.cornerRadii){const polygon=loopPolygon(loop);return {polygon,inner:inset(p,polygon,loop.width)};}
 const {points,radii}=surfaceCorners(loop),outer=roundSurfacePolygon(points,radii,q=>surfacePoint(p,q)),rawInner=inset(p,points,loop.width),inner=roundSurfacePolygon(rawInner,outer.effectiveRadii.map((r,i)=>{const a=points[(i+points.length-1)%points.length],c=points[i],b=points[(i+1)%points.length],turn=(c[0]-a[0])*(b[1]-c[1])-(c[1]-a[1])*(b[0]-c[0]);return r?Math.max(0,r-(turn*polygonArea(points)>0?loop.width:-loop.width)):0;}),q=>surfacePoint(p,q)).polygon;
 if(!simplePolygon(outer.polygon)||!simplePolygon(inner))throw new Error('O raio não cabe neste contorno. Reduza os cantos selecionados.');
 return {polygon:outer.polygon,inner};
}
export function validateSurfaceCuts(p:Project):void{
 for(const loop of p.surfaceLoops??[])if(loop.enabled)cutPolygons(p,loop);
}
export function applySurfaceLoops(mesh:MeshData,p:Project):MeshData{
 const loops=p.surfaceLoops?.filter(l=>l.enabled);if(!loops?.length)return mesh;
 const windows:Instance[]=[],panels:Instance[]=[],regions:{id:string;material:number;polygon:SurfacePoint[];materials?:number[]}[]=[];
 for(const loop of loops)for(const side of loop.mirror?[1,-1]:[1]){
  const cut=cutPolygons(p,loop),polygon=cut.polygon.map(([u,v]):SurfacePoint=>[u,v*side]),inner=cut.inner.map(([u,v]):SurfacePoint=>[u,v*side]),list=loop.kind==='window'?windows:panels,material=loop.kind==='window'?16+windows.length:129+panels.length*2;
  list.push({loop,polygon,inner,material,side});
 }
 for(const instance of [...panels,...windows])for(const side of [1,-1]){
  const outer=half(instance.polygon,side),inner=half(instance.inner,side),scale=mesh.ringSize/12,map=([u,v]:SurfacePoint):SurfacePoint=>[u,side===1?v/scale:1+v/scale];
  if(outer.length<3||inner.length<3||Math.abs(polygonArea(outer))<1e-9||Math.abs(polygonArea(inner))<1e-9)continue;
  regions.push({id:`outer-${instance.loop.id}-${instance.side}-${side}`,material:instance.loop.kind==='window'?2:instance.material-1,polygon:outer.map(map),...(instance.loop.kind==='window'?{materials:[0,2,3,4,250]}:{})},{id:`inner-${instance.loop.id}-${instance.side}-${side}`,material:instance.material,polygon:inner.map(map),...(instance.loop.kind==='window'?{materials:[0,2,3,4,250]}:{})});
 }
 let source=unwrap({...mesh,regions:new Uint8Array(Array.from(mesh.regions??new Uint8Array(mesh.indices.length/3),r=>r===2?250:r))});
 // Recortar também vidro/vedação anteriores antes de classificar a pele da porta.
 if(source.regions?.some(r=>r===250||r===3||r===4))source=partitionWindows(source,regions.filter(r=>r.material>=128).map(r=>({...r,preserveMaterial:true,materials:[2,3,4,250]})),false,false);
 // Limpar lascas antes do rebaixo: deslocá-las primeiro transforma erros
 // submicrométricos do particionamento em dobras visíveis na vedação.
 const central=windows.some(w=>w.loop.centerSymmetry),tolerance=1e-7,weldTolerance=1e-6;
 let result=finishCutTopology(stitchRoof(weldStoredVertices(stabilize(central?alignRoofSeam(partitionWindows(source,regions),source):partitionWindows(source,regions)),weldTolerance)),tolerance);
 result=weldStoredVertices(stabilize(glazing(result,p,windows)),weldTolerance);
 if(panels.length)result=stabilize(weldStoredVertices(partitionWindows(unwrap(result),regions.filter(r=>r.material>=128).map(r=>({...r,preserveMaterial:true,materials:[2,3,4,250]})),false,false),weldTolerance));
 const bodyPositions=result.positions.slice(),bodyRegions=result.regions!.slice(),normals=meshNormals(result),parts:NonNullable<MeshData['parts']>=[...(mesh.parts??[])];
 for(const panel of panels){const faces:number[]=[],vertices=new Set<number>();
  for(let face=0;face<result.indices.length/3;face++){const material=result.regions![face];if(material===0||material===1||material===panel.material-1||material>=128&&material!==panel.material)continue;const ids=Array.from(result.indices.subarray(face*3,face*3+3));if(!pointInPolygon(centroid(result,ids),panel.inner))continue;faces.push(face);ids.forEach(id=>vertices.add(id));bodyRegions[face]=1;}
  if(!faces.length)throw new Error('O painel não encontrou uma região de chapa.');
  if(panel.loop.visible)parts.push({id:`panel-${panel.loop.id}-${panel.side}`,name:`${panel.loop.name}${panel.loop.mirror?panel.side===1?' · lado 1':' · lado 2':''}`,mesh:finishCutTopology(panelPart(result,faces,normals))});
  for(const id of vertices)normals[id].forEach((n,j)=>bodyPositions[id*3+j]-=n*Math.max(3,panel.loop.depth)/1000);
 }
 for(let i=0;i<bodyRegions.length;i++){const r=bodyRegions[i];if(r===250)bodyRegions[i]=2;else if(r>=128)bodyRegions[i]=(r%2===0)?1:0;}
 result=weldStoredVertices(stabilize({...result,positions:bodyPositions,regions:bodyRegions}),weldTolerance);
 return {...finishCutTopology(result),...(parts.length?{parts}:{})};
}

export function regularizeSurfaceTopology(mesh:MeshData):MeshData{
 // Um ombro plano pode coincidir com a faixa de transição do arco. Nesse
 // caso os dois anéis amostram a mesma reta em posições diferentes: retirar
 // as faces sem área e conformar as arestas conserva essa superfície plana.
 const indices:number[]=[],regions:number[]=[];
 for(let i=0;i<mesh.indices.length;i+=3){const ids=Array.from(mesh.indices.subarray(i,i+3)),points=ids.map(id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),[a,b,c]=points,u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]),longest=Math.max(...points.map((q,j)=>Math.hypot(...q.map((v,k)=>v-points[(j+1)%3][k]))));
  if(area<1e-10||mesh.regions?.[i/3]===1&&Math.max(...points.map(q=>q[0]))-Math.min(...points.map(q=>q[0]))<1e-7&&area/(longest||1)<1e-7)continue;
  indices.push(...ids);regions.push(mesh.regions?.[i/3]??0);
 }
 return finishCutTopology(weldStoredVertices({...mesh,indices:new Uint32Array(indices),regions:new Uint8Array(regions)},1e-6),1e-6);
}
