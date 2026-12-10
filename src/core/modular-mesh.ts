import {edgeControls,netPoint,patchNet} from './modular-body.ts';
import type {ModularBody,BodyPatch,Point3} from './modular-body.ts';
import type {MeshData} from './geometry.ts';
function shell(body:ModularBody,patches:BodyPatch[],offset:Point3,n:number):MeshData{
 const faceModules:string[]=[],positions:number[]=[],uv:number[]=[],indices:number[]=[],regions:number[]=[],vertices=new Map<string,number>();
 const nodes=new Map(body.nodes.map(n=>[n.id,n])),edges=new Map(body.edges.map(e=>[e.id,e]));
 for(const p of patches){const net=patchNet(body,p);
  for(const side of body.mirror?[1,-1]:[1]){
   const grid:number[][]=[];
   for(let i=0;i<=n;i++){grid[i]=[];for(let j=0;j<=n;j++){
    const q=netPoint(net,i/n,j/n);q[0]+=offset[0];q[1]+=offset[1];q[2]+=offset[2];
    const edge=j===0?p.v0:j===n?p.v1:i===0?p.u0:i===n?p.u1:null,k=j===0||j===n?i:j;
    const e=edge?edges.get(edge)!:null,node=e&&(k===0?e.start:k===n?e.end:null);
    const key=(node?`n:${node}`:edge?`e:${edge}:${k}`:`p:${p.id}:${i}:${j}`)+(Math.abs(q[2])<1e-7?'':`:${side}`);
    let id=vertices.get(key);if(id===undefined){id=positions.length/3;vertices.set(key,id);positions.push(q[0]/1000,q[1]/1000,q[2]*side/1000);uv.push(q[0]/5000+.5,q[2]*side/2000);}
    grid[i][j]=id;
   }}
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];indices.push(...(side===1?[a,c,b,a,d,c]:[a,b,c,a,c,d]));regions.push(p.material,p.material);faceModules.push(p.module,p.module);}
  }
 }
 // A montagem guiada é uma pele completa: fecha os dois contornos das extremidades.
 if(body.assembly&&body.modules.some(m=>m.id==='body-base')){
  const uses=new Map<string,{a:number;b:number;count:number;owner:string}>();
  for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){const a=indices[i+j],b=indices[i+(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`,old=uses.get(key);if(old)old.count++;else uses.set(key,{a,b,count:1,owner:faceModules[i/3]});}
  const open=new Map([...uses.values()].filter(e=>e.count===1).map(e=>[e.a,e]));
  while(open.size){
   const start=open.values().next().value!,loop:typeof start[]=[];let edge=start;
   while(open.has(edge.a)){loop.push(edge);open.delete(edge.a);const next=open.get(edge.b);if(!next)break;edge=next;}
   if(loop.length<3||loop.at(-1)!.b!==start.a)continue;
   const center=positions.length/3;
   for(let k=0;k<3;k++)positions.push(loop.reduce((sum,e)=>sum+positions[e.a*3+k],0)/loop.length);
   uv.push(.5,.5);
   for(const e of loop){indices.push(e.b,e.a,center);regions.push(0);faceModules.push(e.owner);}
  }
 }
 const count=positions.length/3,normals=Array.from({length:count},()=>[0,0,0]),boundary=new Map<string,{a:number;b:number;count:number}>();
 for(let i=0;i<indices.length;i+=3){const ids=indices.slice(i,i+3),a=ids.map(id=>positions.slice(id*3,id*3+3)),u=a[1].map((v,j)=>v-a[0][j]),v=a[2].map((v,j)=>v-a[0][j]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  for(const id of ids)for(let j=0;j<3;j++)normals[id][j]+=normal[j];
  for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`,old=boundary.get(key);if(old)old.count++;else boundary.set(key,{a,b,count:1});}
 }
 const outerFaces=indices.length,owners=new Map<string,string>();
 for(let i=0;i<outerFaces;i+=3)for(let j=0;j<3;j++){const a=indices[i+j],b=indices[i+(j+1)%3];owners.set(a<b?`${a}:${b}`:`${b}:${a}`,faceModules[i/3]);}
 for(let id=0;id<count;id++){const normal=normals[id],length=Math.hypot(...normal)||1;positions.push(...normal.map((v,j)=>positions[id*3+j]-v/length*body.thickness/1000));uv.push(uv[id*2],uv[id*2+1]);}
 for(let i=0;i<outerFaces;i+=3){indices.push(indices[i]+count,indices[i+2]+count,indices[i+1]+count);regions.push(1);faceModules.push(faceModules[i/3]);}
 for(const {a,b,count:uses}of boundary.values())if(uses===1){indices.push(b,a,a+count,b,a+count,b+count);regions.push(1,1);const owner=owners.get(a<b?`${a}:${b}`:`${b}:${a}`)!;faceModules.push(owner,owner);}
 return {faceModules,positions:new Float32Array(positions),indices:new Uint32Array(indices),uv:new Float32Array(uv),regions:new Uint8Array(regions),ringSize:0,rings:0};
}
export function buildModularMesh(body:ModularBody,subdivisions=12):MeshData{
 const n=Math.max(4,Math.min(24,Math.round(subdivisions))),active=body.modules.filter(m=>m.enabled),joined=active.filter(m=>m.connection==='joined'),parts:NonNullable<MeshData['parts']>=[];
 const main=joined.length?shell(body,body.patches.filter(p=>joined.some(m=>m.id===p.module)),[0,0,0],n):null;
 for(const m of active.filter(m=>m.connection==='separate'))parts.push({id:m.id,name:m.name,mesh:shell(body,body.patches.filter(p=>p.module===m.id),m.offset,n)});
 const result=main??parts.shift()?.mesh;if(!result)throw new Error('Ative pelo menos um módulo com superfície.');
 return parts.length?{...result,parts}:result;
}
