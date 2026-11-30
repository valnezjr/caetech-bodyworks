import type { MeshData } from './geometry.ts';
import type { Project, Section } from './project.ts';

type Point = [number,number,number];
type Evaluate = (t:number)=>Section;
const wheelCenter=330;
const sides=24;

function outer(p:Project,s:Section): Point[] {
  const x=(s.t-.5)*p.length,w=s.width/2,f=p.floor;
  return [[x,s.roof,0],[x,s.roof-25,w*s.roofRatio],[x,s.shoulder,w*.94],
    [x,f+(s.shoulder-f)*.72,w],[x,f+55,w*.94],[x,f,w*.65]];
}
function atHeight(profile:Point[],height:number): Point {
  for(let i=1;i<profile.length;i++) {
    const a=profile[i-1],b=profile[i];
    if(a[1]>=height&&b[1]<=height) {
      const t=(height-a[1])/(b[1]-a[1]);
      return [a[0],height,a[2]+(b[2]-a[2])*t];
    }
  }
  return profile.at(-1)!;
}

export function wheelArchIssues(p:Project,evaluate:Evaluate): string[] {
  if(!p.wheelArches.enabled) return [];
  const {radius,depth}=p.wheelArches;
  if(p.wheelbase/2+radius>=p.length/2-20) return ['Os arcos ultrapassam os balanços. Reduza o entre-eixos ou aumente o comprimento.'];
  for(const center of [-p.wheelbase/2,p.wheelbase/2]) {
    for(let i=0;i<=sides;i++) {
      const angle=i/sides*Math.PI,x=center-radius*Math.cos(angle),height=Math.max(p.floor,wheelCenter+radius*Math.sin(angle));
      const s=evaluate(x/p.length+.5);
      if(height>=s.roof-60) return ['O arco alcança o teto. Aumente a altura das seções ou reduza o raio.'];
      if(atHeight(outer(p,s),height)[2]-depth<80) return ['A caixa de roda invade a região central. Aumente a largura ou reduza a profundidade.'];
    }
  }
  return [];
}

// O notch percorre a lateral, volta para dentro e desce até o piso central.
// Fora do arco, o retorno colapsa no piso sem modificar a superfície externa.
function profile(p:Project,s:Section,height:number): Point[] {
  const original=outer(p,s),edge=atHeight(original,height);
  const inner=height<=p.floor+1e-7?edge[2]:Math.max(80,edge[2]-p.wheelArches.depth);
  const innerFloor=Math.min(inner,original.at(-1)![2]);
  const half:Point[]=[...original.map(point=>point[1]<height?edge:point),
    [edge[0],height,inner],[edge[0],p.floor,innerFloor],[edge[0],p.floor,0]];
  return [...half,...half.slice(1,-1).reverse().map(([x,y,z]):Point=>[x,y,-z])];
}

export function buildArchedMesh(p:Project,subdivisions:number,evaluate:Evaluate): MeshData {
  const centers=[-p.wheelbase/2,p.wheelbase/2],radius=p.wheelArches.radius;
  const stations:{x:number;height:number;order:number}[]=[];
  function heightAt(x:number) {
    for(const c of centers) if(Math.abs(x-c)<radius-1e-6)
      return Math.max(p.floor,wheelCenter+Math.sqrt(Math.max(0,radius**2-(x-c)**2)));
    return p.floor;
  }
  for(let i=0;i<p.sections.length-1;i++) {
    for(let k=0;k<subdivisions;k++) {
      const t=p.sections[i].t+(p.sections[i+1].t-p.sections[i].t)*k/subdivisions,x=(t-.5)*p.length;
      if(centers.some(c=>Math.abs(Math.abs(x-c)-radius)<1e-6)) continue;
      stations.push({x,height:heightAt(x),order:0});
    }
  }
  stations.push({x:p.length/2,height:p.floor,order:0});
  for(const center of centers) {
    stations.push({x:center-radius,height:p.floor,order:-1});
    for(let i=0;i<=sides;i++) {
      const angle=i/sides*Math.PI;
      stations.push({x:center-radius*Math.cos(angle),height:Math.max(p.floor,wheelCenter+radius*Math.sin(angle)),order:0});
    }
    stations.push({x:center+radius,height:p.floor,order:1});
  }
  stations.sort((a,b)=>a.x-b.x||a.order-b.order);
  const unique=stations.filter((s,i)=>!i||Math.abs(s.x-stations[i-1].x)>1e-6||Math.abs(s.height-stations[i-1].height)>1e-6);
  const ringSize=48,positions:number[]=[],uv:number[]=[],indices:number[]=[],rings:number[][]=[];
  const regions:number[]=[];
  const weld=new Map<string,number>();
  function vertex(p:Point,u:number,v:number) {
    const xyz=p.map(n=>n/1000),key=xyz.map(n=>n.toFixed(8)).join(':');
    const existing=weld.get(key);
    if(existing!==undefined) return existing;
    const id=positions.length/3;positions.push(...xyz);uv.push(u,v);weld.set(key,id);return id;
  }
  function triangle(a:number,b:number,c:number,region=0) {
    if(a===b||b===c||a===c) return;
    const ab=[0,1,2].map(j=>positions[b*3+j]-positions[a*3+j]);
    const ac=[0,1,2].map(j=>positions[c*3+j]-positions[a*3+j]);
    if(Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])<1e-11) return;
    indices.push(a,b,c);regions.push(region);
  }
  for(const station of unique) {
    const t=station.x/p.length+.5,corners=profile(p,evaluate(t),station.height),ring:number[]=[];
    for(let k=0;k<ringSize;k++) {
      const i=Math.floor(k/3),u=(k%3)/3,a=corners[i],b=corners[(i+1)%16];
      ring.push(vertex(a.map((n,j)=>n+(b[j]-n)*u) as Point,t,k/ringSize));
    }
    const previous=rings.at(-1);
    if(previous) for(let k=0;k<ringSize;k++) {
      const next=(k+1)%ringSize;
      const coplanar=Math.abs(station.x-unique[rings.length-1].x)<1e-6;
      const region=coplanar||[5,6,9,10].includes(Math.floor(k/3))?1:0;
      triangle(previous[k],previous[next],ring[k],region);triangle(previous[next],ring[next],ring[k],region);
    }
    rings.push(ring);
  }
  for(const r of [0,rings.length-1]) {
    const s=evaluate(r===0?0:1),center=vertex([(s.t-.5)*p.length,(s.roof+p.floor)/2,0],s.t,.5),ring=rings[r];
    for(let k=0;k<ringSize;k++) {
      const a=ring[k],b=ring[(k+1)%ringSize];
      if(r===0) triangle(center,b,a);else triangle(center,a,b);
    }
  }
  // Nas pernas verticais do arco, estações coplanares compartilham segmentos
  // com amostragens distintas. Inserir os vértices colineares fecha as junções T.
  const byX=new Map<string,number[]>();
  for(let id=0;id<positions.length/3;id++) {
    const key=positions[id*3].toFixed(7),list=byX.get(key)??[];list.push(id);byX.set(key,list);
  }
  let stitched=indices;
  let stitchedRegions=regions;
  for(let pass=0;pass<4;pass++) {
    const edgeKey=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
    const counts=new Map<string,number>();
    for(let i=0;i<stitched.length;i+=3) for(let e=0;e<3;e++) {
      const key=edgeKey(stitched[i+e],stitched[i+(e+1)%3]);counts.set(key,(counts.get(key)??0)+1);
    }
    const output:number[]=[],outputRegions:number[]=[];let splits=0;
    for(let i=0;i<stitched.length;i+=3) {
      const face=stitched.slice(i,i+3);let split=false;
      for(let e=0;e<3&&!split;e++) {
        const a=face[e],b=face[(e+1)%3],c=face[(e+2)%3];
        if(counts.get(edgeKey(a,b))!==1||Math.abs(positions[a*3]-positions[b*3])>1e-8) continue;
        const d=[0,1,2].map(j=>positions[b*3+j]-positions[a*3+j]),length2=d.reduce((n,v)=>n+v*v,0);
        const points:{id:number;t:number}[]=[];
        for(const id of byX.get(positions[a*3].toFixed(7))??[]) {
          if(id===a||id===b||id===c) continue;
          const v=[0,1,2].map(j=>positions[id*3+j]-positions[a*3+j]);
          const t=v.reduce((n,value,j)=>n+value*d[j],0)/length2;
          if(t<1e-7||t>1-1e-7||Math.hypot(...v.map((n,j)=>n-t*d[j]))>1e-8) continue;
          points.push({id,t});
        }
        if(!points.length) continue;
        const chain=[a,...points.sort((a,b)=>a.t-b.t).map(p=>p.id),b];
        for(let k=0;k<chain.length-1;k++) { output.push(chain[k],chain[k+1],c);outputRegions.push(stitchedRegions[i/3]); }
        split=true;splits++;
      }
      if(!split) { output.push(...face);outputRegions.push(stitchedRegions[i/3]); }
    }
    stitched=output;stitchedRegions=outputRegions;if(!splits) break;
  }
  return {positions:new Float32Array(positions),indices:new Uint32Array(stitched),uv:new Float32Array(uv),ringSize,rings:rings.length,regions:new Uint8Array(stitchedRegions)};
}
