import type {MeshData} from './geometry.ts';
import {convexPieces} from './polygon.ts';
type UV=[number,number];
interface Vertex{id:number;bary:[number,number,number]}
interface Face{vertices:Vertex[];material:number}
interface Region{material:number;polygon:UV[];preserveMaterial?:boolean;materials?:number[]}
type Operation={ids:number[];weights:number[];edge?:number};
let previous:{source:MeshData;signature:string;result:MeshData;operations:Operation[]}|undefined;
function same(a:ArrayLike<number>,b:ArrayLike<number>){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}

// Recorte local: só a faixa que encontra o contorno é subdividida. Os pontos
// sobre arestas originais são compartilhados e propagados para a face vizinha.
export function partitionWindows(mesh:MeshData,regions:Region[],precisionPass=false,reuse=true):MeshData{
  const signature=JSON.stringify(regions),operations:Operation[]=[];
  const positions=Array.from(mesh.positions),uv=Array.from(mesh.uv),faces:{original:number[];polygons:Face[];local:Set<number>}[]=[],edgeCuts=new Map<string,Map<number,number>>();
  // As normais da chapa pertencem à superfície anterior ao recorte. Recalculá-las
  // pela área dos fragmentos altera os reflexos mesmo sem mover a superfície.
  const normals=new Array<number>(positions.length).fill(0);
  for(let i=0;i<mesh.indices.length;i+=3){
    const ids=Array.from(mesh.indices.subarray(i,i+3)),[a,b,c]=ids;
    const ab=[0,1,2].map(k=>positions[b*3+k]-positions[a*3+k]),ac=[0,1,2].map(k=>positions[c*3+k]-positions[a*3+k]);
    const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    for(const id of ids)for(let k=0;k<3;k++)normals[id*3+k]+=n[k];
  }
  for(let i=0;i<normals.length;i+=3){const length=Math.hypot(...normals.slice(i,i+3))||1;for(let k=0;k<3;k++)normals[i+k]/=length;}
  if(mesh.bodyNormals)for(let i=0;i<normals.length;i+=3){
    const n=mesh.bodyNormals.subarray(i,i+3);
    if(Math.hypot(...n)>.1)for(let k=0;k<3;k++)normals[i+k]=n[k];
  }
  // O desenho UV e a conectividade não mudam ao ajustar muitas linhas.
  // Reaproveitar o recorte evita refazer suas interseções em cada movimento.
  const cached=previous;
  if(reuse&&!precisionPass&&cached&&cached.signature===signature&&same(mesh.uv,cached.source.uv)&&same(mesh.indices,cached.source.indices)&&same(mesh.regions??[],cached.source.regions??[])){
    for(const operation of cached.operations){
      for(let k=0;k<3;k++){
        const {ids,weights,edge}=operation;
        if(edge!==undefined){positions.push(positions[ids[0]*3+k]+(positions[ids[1]*3+k]-positions[ids[0]*3+k])*edge);normals.push(normals[ids[0]*3+k]+(normals[ids[1]*3+k]-normals[ids[0]*3+k])*edge);}
        else{positions.push(ids.reduce((sum,id,j)=>sum+positions[id*3+k]*weights[j],0));normals.push(ids.reduce((sum,id,j)=>sum+normals[id*3+k]*weights[j],0));}
      }
    }
    return {...mesh,bodyNormals:new Float32Array(normals),positions:new Float32Array(positions),uv:cached.result.uv,indices:cached.result.indices,regions:cached.result.regions};
  }
  const edgeKey=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
  const definitions=regions.flatMap(region=>convexPieces(region.polygon).map(polygon=>({...region,polygon}))).map(r=>{
    const area=r.polygon.reduce((s,a,i)=>{const b=r.polygon[(i+1)%r.polygon.length];return s+a[0]*b[1]-b[0]*a[1];},0),sign=area>0?1:-1;
    return {...r,bounds:[Math.min(...r.polygon.map(q=>q[0])),Math.max(...r.polygon.map(q=>q[0])),Math.min(...r.polygon.map(q=>q[1])),Math.max(...r.polygon.map(q=>q[1]))],planes:r.polygon.map((a,i)=>{const b=r.polygon[(i+1)%r.polygon.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a:-(b[1]-a[1])/length*sign,b:(b[0]-a[0])/length*sign,c:((b[1]-a[1])*a[0]-(b[0]-a[0])*a[1])/length*sign};})};
  });
  for(let i=0;i<mesh.indices.length;i+=3){
    const original=Array.from(mesh.indices.subarray(i,i+3)),local=new Set(original),cache=new Map<string,number>();
    let polygons:Face[]=[{vertices:original.map((id,j)=>({id,bary:[j===0?1:0,j===1?1:0,j===2?1:0]})),material:mesh.regions?.[i/3]??0}];
    const values=original.map(id=>uv[id*2+1]),wrap=Math.max(...values)-Math.min(...values)>.5;
    if(!wrap)for(const region of definitions){
      if(region.materials&&!region.materials.includes(mesh.regions?.[i/3]??0))continue;
      if((mesh.regions?.[i/3]??0)!==0&&!region.materials&&(!region.preserveMaterial||mesh.regions?.[i/3]===1))continue;
      const split=(poly:Vertex[],plane:typeof region.planes[number]):[Vertex[],Vertex[]]=>{
        const distance=(v:Vertex)=>plane.a*uv[v.id*2]+plane.b*uv[v.id*2+1]+plane.c,ds=poly.map(distance),epsilon=1e-7;
        if(ds.every(v=>v>=-epsilon))return [poly,[]];if(ds.every(v=>v<=epsilon))return [[],poly];
        const inside:Vertex[]=[],outside:Vertex[]=[];
        for(let j=0;j<poly.length;j++){
          const a=poly[j],b=poly[(j+1)%poly.length],da=ds[j],db=ds[(j+1)%poly.length];
          if(da>=-epsilon)inside.push(a);if(da<=epsilon)outside.push(a);
          if(da>epsilon&&db<-epsilon||da<-epsilon&&db>epsilon){
            const t=da/(da-db),bary=a.bary.map((v,k)=>v+(b.bary[k]-v)*t) as Vertex['bary'];
            let id:number|undefined;const zero=bary.findIndex(v=>Math.abs(v)<1e-9);
            if(zero>=0){
              const indices=[0,1,2].filter(k=>k!==zero),va=original[indices[0]],vb=original[indices[1]],weight=va<vb?bary[indices[1]]:bary[indices[0]],key=edgeKey(va,vb),cuts=edgeCuts.get(key)??new Map<number,number>(),parameter=Math.round(weight*1e8)/1e8;
              if(parameter<=1e-8)id=Math.min(va,vb);else if(parameter>=1-1e-8)id=Math.max(va,vb);else{id=cuts.get(parameter);if(id===undefined){id=positions.length/3;const lo=Math.min(va,vb),hi=Math.max(va,vb);for(let k=0;k<3;k++)positions.push(positions[lo*3+k]+(positions[hi*3+k]-positions[lo*3+k])*parameter);for(let k=0;k<2;k++)uv.push(uv[lo*2+k]+(uv[hi*2+k]-uv[lo*2+k])*parameter);for(let k=0;k<3;k++)normals.push(normals[lo*3+k]+(normals[hi*3+k]-normals[lo*3+k])*parameter);operations.push({ids:[lo,hi],weights:[],edge:parameter});cuts.set(parameter,id);edgeCuts.set(key,cuts);}}
            }else{
              const key=bary.map(v=>v.toFixed(9)).join(':');id=cache.get(key);if(id===undefined){id=positions.length/3;for(let k=0;k<3;k++)positions.push(bary.reduce((sum,v,j)=>sum+positions[original[j]*3+k]*v,0));for(let k=0;k<2;k++)uv.push(bary.reduce((sum,v,j)=>sum+uv[original[j]*2+k]*v,0));for(let k=0;k<3;k++)normals.push(bary.reduce((sum,v,j)=>sum+normals[original[j]*3+k]*v,0));operations.push({ids:original,weights:bary});cache.set(key,id);}
            }
            local.add(id!);const v={id:id!,bary};inside.push(v);outside.push(v);
          }
        }
        return [inside,outside];
      };
      const next:Face[]=[];
      for(const face of polygons){
        const xs=face.vertices.map(v=>uv[v.id*2]),ys=face.vertices.map(v=>uv[v.id*2+1]),b=region.bounds;
        if(Math.max(...xs)<b[0]-1e-9||Math.min(...xs)>b[1]+1e-9||Math.max(...ys)<b[2]-1e-9||Math.min(...ys)>b[3]+1e-9){next.push(face);continue;}
        let inner=face.vertices;
        for(const plane of region.planes){if(inner.length<3)break;const [inside,outside]=split(inner,plane);if(outside.length>=3)next.push({vertices:outside,material:face.material});inner=inside;}
        if(inner.length>=3)next.push({vertices:inner,material:region.preserveMaterial?face.material:region.material});
      }
      polygons=next;
    }
    faces.push({original,polygons,local});
  }
  const indices:number[]=[],materials:number[]=[];
  for(const face of faces){
    for(let j=0;j<3;j++)for(const id of edgeCuts.get(edgeKey(face.original[j],face.original[(j+1)%3]))?.values()??[])face.local.add(id);
    for(const polygon of face.polygons){
      const dense:number[]=[];
      polygon.vertices.forEach((v,i)=>{
        const a=v.id,b=polygon.vertices[(i+1)%polygon.vertices.length].id,dx=uv[b*2]-uv[a*2],dy=uv[b*2+1]-uv[a*2+1],length2=dx*dx+dy*dy;
        dense.push(a);if(length2<1e-20)return;
        const extra=[...face.local].filter(id=>id!==a&&id!==b).map(id=>({id,t:((uv[id*2]-uv[a*2])*dx+(uv[id*2+1]-uv[a*2+1])*dy)/length2,d:Math.abs(dx*(uv[id*2+1]-uv[a*2+1])-dy*(uv[id*2]-uv[a*2]))/Math.sqrt(length2)})).filter(q=>q.t>1e-7&&q.t<1-1e-7&&q.d<2e-9&&Math.hypot(...[0,1,2].map(k=>positions[q.id*3+k]-positions[a*3+k]-(positions[b*3+k]-positions[a*3+k])*q.t))<1e-7).sort((a,b)=>a.t-b.t);
        dense.push(...extra.map(q=>q.id));
      });
      const poly=dense.filter((id,i)=>id!==dense[(i+dense.length-1)%dense.length]);if(poly.length<3)continue;
      // Recortes quase coincidentes com uma seção podem formar uma faixa
      // submicrométrica. Não criar centroides nela: eles virariam junções T
      // depois da soldagem de precisão do contorno.
      if(precisionPass&&face.polygons.length>1){
        const a=poly[0],normal=[0,0,0];let longest=0;
        for(let j=1;j<poly.length-1;j++){
          const ab=[0,1,2].map(k=>positions[poly[j]*3+k]-positions[a*3+k]),ac=[0,1,2].map(k=>positions[poly[j+1]*3+k]-positions[a*3+k]);
          normal[0]+=ab[1]*ac[2]-ab[2]*ac[1];normal[1]+=ab[2]*ac[0]-ab[0]*ac[2];normal[2]+=ab[0]*ac[1]-ab[1]*ac[0];
        }
        poly.forEach((id,j)=>{longest=Math.max(longest,Math.hypot(...[0,1,2].map(k=>positions[id*3+k]-positions[poly[(j+1)%poly.length]*3+k])));});
        if(longest>0&&Math.hypot(...normal)/longest<1e-6)continue;
      }
      if(poly.length===3){indices.push(...poly);materials.push(polygon.material);continue;}
      const center=positions.length/3;for(let k=0;k<3;k++)positions.push(poly.reduce((s,id)=>s+positions[id*3+k]/poly.length,0));for(let k=0;k<2;k++)uv.push(poly.reduce((s,id)=>s+uv[id*2+k]/poly.length,0));
      for(let k=0;k<3;k++)normals.push(poly.reduce((sum,id)=>sum+normals[id*3+k]/poly.length,0));
      operations.push({ids:poly,weights:poly.map(()=>1/poly.length)});
      for(let k=0;k<poly.length;k++){indices.push(center,poly[k],poly[(k+1)%poly.length]);materials.push(polygon.material);}
    }
  }
  const result={...mesh,bodyNormals:new Float32Array(normals),positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),regions:new Uint8Array(materials)};
  if(reuse&&!precisionPass)previous={source:mesh,signature,result,operations};
  return result;
}
