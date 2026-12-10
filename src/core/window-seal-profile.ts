import type {MeshData} from './geometry.ts';
import {weldStoredVertices} from './mesh-weld.ts';
type Point=[number,number,number];
interface Vertex{id:number;t:number;edge?:[number,number]}
// Subdivide as faces da faixa existente: XY permanece dentro das faces originais,
// evitando inversões nos cantos côncavos. O volume é construído apenas em Z.
export function roundWindowSeal(mesh:MeshData,outer:Set<number>,bodyNormals:Map<number,Point>,glassNormals:Map<number,Point>):MeshData{
  const normals=mesh.bodyNormals?Array.from(mesh.bodyNormals):undefined;
  const positions=Array.from(mesh.positions),uv=Array.from(mesh.uv),indices:number[]=[],regions:number[]=[],cache=new Map<string,number>();
  const point=(a:number,b:number,q:number):Vertex=>{
    if(!outer.has(a))[a,b]=[b,a];const key=`${a}:${b}:${q}`;let id=cache.get(key);
    if(id===undefined){
      const pa=Array.from(mesh.positions.subarray(a*3,a*3+3)),pb=Array.from(mesh.positions.subarray(b*3,b*3+3)),dx=pb[0]-pa[0],dy=pb[1]-pa[1],width=Math.max(.001,Math.hypot(dx,dy)),limit=width*3;
      const slope=(normal:Point|undefined)=>normal&&Math.abs(normal[2])>1e-12?Math.max(-limit,Math.min(limit,-(normal[0]*dx+normal[1]*dy)/normal[2])):0;
      const m0=slope(bodyNormals.get(a)),m1=slope(glassNormals.get(b)),height=Math.min(.0015,Math.max(.0006,width*.12)),side=pa[2]<0?-1:1,z=(2*q**3-3*q*q+1)*pa[2]+(q**3-2*q*q+q)*m0+(-2*q**3+3*q*q)*pb[2]+(q**3-q*q)*m1+side*height*Math.sin(Math.PI*q)**2;
      id=positions.length/3;normals?.push(0,0,0);positions.push(pa[0]+dx*q,pa[1]+dy*q,z);uv.push(mesh.uv[a*2]+(mesh.uv[b*2]-mesh.uv[a*2])*q,mesh.uv[a*2+1]+(mesh.uv[b*2+1]-mesh.uv[a*2+1])*q);cache.set(key,id);
    }return {id,t:q,edge:[a,b]};
  };
  for(let i=0;i<mesh.indices.length;i+=3){
    const material=mesh.regions?.[i/3]??0,ids=Array.from(mesh.indices.subarray(i,i+3));
    if(material!==2){indices.push(...ids);regions.push(material);continue;}
    let polygons:Vertex[][]=[ids.map(id=>({id,t:outer.has(id)?0:1}))];
    for(const level of [.16,.32,.5,.68,.84]){
      const next:Vertex[][]=[];
      for(const poly of polygons){
        if(poly.every(v=>v.t<=level)||poly.every(v=>v.t>=level)){next.push(poly);continue;}
        const below:Vertex[]=[],above:Vertex[]=[];
        poly.forEach((a,j)=>{
          const b=poly[(j+1)%poly.length];if(a.t<=level)below.push(a);if(a.t>=level)above.push(a);
          if(a.t<level&&b.t>level||a.t>level&&b.t<level){
            const edge=a.edge&&(!b.edge&&a.edge.includes(b.id)||b.edge&&a.edge[0]===b.edge[0]&&a.edge[1]===b.edge[1])?a.edge:b.edge&&!a.edge&&b.edge.includes(a.id)?b.edge:[a.id,b.id] as [number,number];
            const v=point(edge[0],edge[1],level);below.push(v);above.push(v);
          }
        });
        if(below.length>=3)next.push(below);if(above.length>=3)next.push(above);
      }polygons=next;
    }
    for(const poly of polygons)for(let j=1;j<poly.length-1;j++){indices.push(poly[0].id,poly[j].id,poly[j+1].id);regions.push(2);}
  }
  return weldStoredVertices({...mesh,...(normals?{bodyNormals:new Float32Array(normals)}:{}),positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),regions:new Uint8Array(regions)},1e-6);
}
