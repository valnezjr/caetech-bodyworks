import type {MeshData} from './geometry.ts';
import {roundWindowSeal} from './window-seal-profile.ts';
type UV=[number,number];
interface Region{id:string;material:number;polygon:UV[]}
type Point=[number,number,number];
interface Station{id:number;t:number}
function area(ids:number[],uv:Float32Array){return ids.reduce((s,a,i)=>{const b=ids[(i+1)%ids.length];return s+uv[a*2]*uv[b*2+1]-uv[b*2]*uv[a*2+1];},0)/2;}
function parameter(id:number,poly:UV[],uv:Float32Array){
  const q:UV=[uv[id*2],uv[id*2+1]];let best=Infinity,result=0;
  poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/(dx*dx+dy*dy))),distance=Math.hypot(q[0]-a[0]-t*dx,q[1]-a[1]-t*dy);if(distance<best){best=distance;result=i+t;}});
  return {t:result>poly.length-1e-5?0:result,distance:best};
}
// A moldura é uma faixa própria entre dois contornos. A malha da chapa não
// recebe o rebaixo, e os vértices interiores antigos da moldura são descartados.
export function rebuildWindowFrames(mesh:MeshData,regions:Region[]):MeshData{
  const edges=new Map<string,{a:number;b:number;count:number}>(),indices:number[]=[],materials:number[]=[],bodyNormals=new Map<number,Point>(),glassNormals=new Map<number,Point>(),outerIds=new Set<number>();
  for(let i=0;i<mesh.indices.length;i+=3){
    const ids=Array.from(mesh.indices.subarray(i,i+3)),material=mesh.regions?.[i/3]??0;
    if(material!==2){
      indices.push(...ids);materials.push(material);
      if(material===0||material===3||material===4){
        const [a,b,c]=ids.map(id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),ab=b.map((v,j)=>v-a[j]),ac=c.map((v,j)=>v-a[j]),normal:Point=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],map=material===4?glassNormals:bodyNormals;
        for(const id of ids){const value=map.get(id)??[0,0,0];map.set(id,value.map((v,j)=>v+normal[j]) as Point);}
      }
      continue;
    }
    // Lascas próximas ao contorno podem chegar com orientação UV invertida.
    // A extração do contorno deve usar a mesma orientação em toda a faixa.
    if(area(ids,mesh.uv)>0)ids.reverse();
    ids.forEach((a,j)=>{const b=ids[(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`,edge=edges.get(key);if(edge)edge.count++;else edges.set(key,{a,b,count:1});});
  }
  if(mesh.bodyNormals)for(const id of bodyNormals.keys())bodyNormals.set(id,Array.from(mesh.bodyNormals.subarray(id*3,id*3+3)) as Point);
  const boundary=[...edges.values()].filter(e=>e.count===1),outgoing=new Map<number,number[]>(),remaining=new Set(boundary.map((_,i)=>i)),loops:number[][]=[];
  boundary.forEach((edge,i)=>outgoing.set(edge.a,[...(outgoing.get(edge.a)??[]),i]));
  while(remaining.size){
    let id=remaining.values().next().value!;
    const first=boundary[id].a,loop:number[]=[];
    while(true){
      if(!remaining.delete(id))throw new Error('Contorno da moldura desconectado.');
      const edge=boundary[id];loop.push(edge.a);if(edge.b===first)break;
      const candidates=(outgoing.get(edge.b)??[]).filter(i=>remaining.has(i));
      if(!candidates.length)throw new Error('Contorno da moldura aberto.');
      const dx=mesh.uv[edge.b*2]-mesh.uv[edge.a*2],dy=mesh.uv[edge.b*2+1]-mesh.uv[edge.a*2+1];
      const turn=(i:number)=>{const next=boundary[i],x=mesh.uv[next.b*2]-mesh.uv[next.a*2],y=mesh.uv[next.b*2+1]-mesh.uv[next.a*2+1];return Math.atan2(dx*y-dy*x,dx*x+dy*y);};
      id=candidates.reduce((a,b)=>turn(a)<turn(b)?a:b);
    }
    loops.push(loop);
  }
  // O recorte pode deixar uma ilha numérica de chapa/vidro dentro da borracha.
  // A faixa será reconstruída: absorver apenas triângulos submilimétricos
  // evita tratar essa ilha como uma terceira janela/contorno.
  for(let l=loops.length-1;l>=0;l--){
    const loop=loops[l];if(loop.length!==3||Math.abs(area(loop,mesh.uv))>1e-11)continue;
    const span=Math.max(...loop.map((a,i)=>Math.hypot(...[0,1].map(k=>mesh.positions[a*3+k]-mesh.positions[loop[(i+1)%3]*3+k]))));
    if(span>.00025)continue;
    const xs=loop.map(id=>mesh.uv[id*2]),ys=loop.map(id=>mesh.uv[id*2+1]);let removed=false;
    for(let i=indices.length-3;i>=0;i-=3){
      if(![0,3,4].includes(materials[i/3]))continue;
      const ids=indices.slice(i,i+3);
      if(Math.abs(area(ids,mesh.uv))>1e-11||!ids.every(id=>mesh.uv[id*2]>=Math.min(...xs)-1e-8&&mesh.uv[id*2]<=Math.max(...xs)+1e-8&&mesh.uv[id*2+1]>=Math.min(...ys)-1e-8&&mesh.uv[id*2+1]<=Math.max(...ys)+1e-8))continue;
      indices.splice(i,3);materials.splice(i/3,1);removed=true;
    }
    if(removed)loops.splice(l,1);
  }
  const append=(a:number,b:number,c:number,flip:boolean)=>{indices.push(...(flip?[a,c,b]:[a,b,c]));materials.push(2);};
  const connect=(outer:Station[],inner:Station[],n:number,flip:boolean)=>{
    let i=0,j=0;
    while(i<outer.length||j<inner.length){
      const a=outer[i%outer.length].id,b=inner[j%inner.length].id,ta=i<outer.length?(i+1===outer.length?n:outer[i+1].t):Infinity,tb=j<inner.length?(j+1===inner.length?n:inner[j+1].t):Infinity;
      if(Math.abs(ta-tb)<.025){const c=outer[(i+1)%outer.length].id,d=inner[(j+1)%inner.length].id;append(a,c,b,flip);append(c,d,b,flip);i++;j++;}
      else if(ta<tb){append(a,outer[(i+1)%outer.length].id,b,flip);i++;}
      else{append(a,inner[(j+1)%inner.length].id,b,flip);j++;}
    }
  };
  for(const region of regions.filter(r=>r.material===2)){
    const glass=regions.find(r=>r.id===region.id.replace('window-trim','window-glass'))!;
    const matching=loops.filter(loop=>loop.every(id=>{const q:UV=[mesh.uv[id*2],mesh.uv[id*2+1]],xs=region.polygon.map(p=>p[0]),ys=region.polygon.map(p=>p[1]);return q[0]>=Math.min(...xs)-1e-6&&q[0]<=Math.max(...xs)+1e-6&&q[1]>=Math.min(...ys)-1e-6&&q[1]<=Math.max(...ys)+1e-6;})).sort((a,b)=>Math.abs(area(b,mesh.uv))-Math.abs(area(a,mesh.uv)));
    if(matching.length!==2)throw new Error('A moldura precisa de dois contornos fechados.');
    const sort=(ids:number[],poly:UV[])=>ids.map(id=>({id,...parameter(id,poly,mesh.uv)})).sort((a,b)=>a.t-b.t),outer=sort(matching[0],region.polygon),inner=sort(matching[1],glass.polygon),n=region.polygon.length;
    const polyArea=region.polygon.reduce((s,a,i)=>{const b=region.polygon[(i+1)%n];return s+a[0]*b[1]-b[0]*a[1];},0),flip=area(matching[0],mesh.uv)*polyArea<0;
    connect(outer,inner,n,flip);
    outer.forEach(q=>outerIds.add(q.id));
  }
  return roundWindowSeal({...mesh,indices:new Uint32Array(indices),regions:new Uint8Array(materials)},outerIds,bodyNormals,glassNormals);
}
