import {appendEndCap} from './end-caps.ts';
import type { MeshData } from './geometry.ts';
import type { Project, Section } from './project.ts';
import {archCenter,wheelDesign,openingHeight,wheelShoulderHeight,sampleCutout} from './wheel-design.ts';
import { surfaceProfilePoint, sectionPoints, surfaceAtHeight, wheelSurfacePoint } from './geometry.ts';
import {wheelBodyNormal} from './wheel-surface-normals.ts';

type Point = [number,number,number];
type Evaluate = (t:number)=>Section;


function outer(p:Project,s:Section): Point[] {
  return sectionPoints(p,s).slice(0,6);
}
export function wheelArchIssues(p:Project,evaluate:Evaluate): string[] {
  if(!p.wheelArches.enabled) return [];
  const designs=(['front','rear'] as const).map(axle=>({axle,center:archCenter(p,axle),design:wheelDesign(p,axle)})).filter(a=>a.design.enabled);
  if(designs.length===2&&designs[0].center+designs[0].design.width/2+20>=designs[1].center-designs[1].design.width/2)return ['As aberturas dianteira e traseira se cruzam. Reduza a largura ou ajuste a posição dos recortes.'];
  for(const {axle,center,design} of designs) {
    const radius=design.width/2,depth=design.depth;
    if(center-radius<=-p.length/2+20||center+radius>=p.length/2-20)return ['Os arcos ultrapassam os overhangs. Aumente o overhang dianteiro/traseiro ou reduza a largura do recorte.'];
    const samples=sampleCutout(design).map(point=>point.u);
    for(const u of samples) {
      const x=center+(u-.5)*design.width,height=openingHeight(p,axle,x);
      const s=evaluate(x/p.length+.5);
      if(height>=Math.max(s.roof,wheelShoulderHeight(p,x))-60) return ['A abertura não deixa espaço sob a superfície superior. Eleve a Shoulder Line ou reduza a altura do recorte.'];
      if(surfaceAtHeight(p,s,height).point[2]-depth<80) return ['A caixa de roda invade a região central. Aumente a largura ou reduza a profundidade.'];
    }
  }
  return [];
}

// O notch percorre a lateral, volta para dentro e desce até o piso central.
// Fora do arco, o retorno colapsa no piso sem modificar a superfície externa.
function profile(p:Project,s:Section,height:number,depth:number): Point[] {
  const original=outer(p,s),cut=surfaceAtHeight(p,s,height),edge=cut.point;
  const inner=height<=p.floor+1e-7?edge[2]:Math.max(80,edge[2]-depth);
  const innerFloor=Math.min(inner,original.at(-1)![2]);
  const half:Point[]=[...original.map((point,index)=>index>cut.segment?edge:point),
    [edge[0],height,inner],[edge[0],p.floor,innerFloor],[edge[0],p.floor,0]];
  return [...half,...half.slice(1,-1).reverse().map(([x,y,z]):Point=>[x,y,-z])];
}

export function buildArchedMesh(p:Project,subdivisions:number,evaluate:Evaluate,preciseNormals=true): MeshData {
  const designs=(['front','rear'] as const).map(axle=>({axle,center:archCenter(p,axle),design:wheelDesign(p,axle)})).filter(a=>a.design.enabled);
  const stations:{x:number;height:number;order:number}[]=[];
  function heightAt(x:number) {
    for(const {axle,center,design} of designs)if(Math.abs(x-center)<design.width/2-1e-6)return openingHeight(p,axle,x);
    return p.floor;
  }
  for(let i=0;i<p.sections.length-1;i++) {
    for(let k=0;k<subdivisions;k++) {
      const t=p.sections[i].t+(p.sections[i+1].t-p.sections[i].t)*k/subdivisions,x=(t-.5)*p.length;
      if(designs.some(({center,design})=>Math.abs(Math.abs(x-center)-design.width/2)<1e-6)) continue;
      stations.push({x,height:heightAt(x),order:0});
    }
  }
  stations.push({x:p.length/2,height:p.floor,order:0});
  for(const {axle,center,design} of designs) {
    const radius=design.width/2;
    stations.push({x:center-radius,height:p.floor,order:-1});
    for(const point of sampleCutout(design)) {
      const x=center+point.x;
      stations.push({x,height:openingHeight(p,axle,x),order:0});
    }
    stations.push({x:center+radius,height:p.floor,order:1});
  }
  // Mais amostras junto às cristas/bordas, sem depender da resolução do loft.
  for(const {center,design} of designs)if(design.fender.construction!=='separate'&&(design.fender.enabled||design.lip.projection)){
    const span=Math.max(design.width/2+design.lip.width,design.fender.enabled?design.fender.width/2+design.fender.influence*2:0);
    for(let i=0;i<=48;i++){
      const x=center-span+i/48*span*2;
      if(x<=-p.length/2||x>=p.length/2||stations.some(s=>Math.abs(s.x-x)<1e-6))continue;
      stations.push({x,height:heightAt(x),order:0});
    }
  }
  stations.sort((a,b)=>a.x-b.x||a.order-b.order);
  const unique=stations.filter((s,i)=>!i||Math.abs(s.x-stations[i-1].x)>1e-6||Math.abs(s.height-stations[i-1].height)>1e-6);
  const ringSize=192,positions:number[]=[],uv:number[]=[],indices:number[]=[],rings:number[][]=[];
  const regions:number[]=[],normals:number[]=[];
  const weld=new Map<string,number>();
  function vertex(p:Point,u:number,v:number) {
    const xyz=p.map(n=>n/1000),key=xyz.map(n=>n.toFixed(8)).join(':');
    const existing=weld.get(key);
    if(existing!==undefined) return existing;
    const id=positions.length/3;positions.push(...xyz);normals.push(0,0,0);uv.push(u,v);weld.set(key,id);return id;
  }
  function triangle(a:number,b:number,c:number,region=0) {
    if(a===b||b===c||a===c) return;
    const ab=[0,1,2].map(j=>positions[b*3+j]-positions[a*3+j]);
    const ac=[0,1,2].map(j=>positions[c*3+j]-positions[a*3+j]);
    if(Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])<1e-11) return;
    indices.push(a,b,c);regions.push(region);
  }
  for(const station of unique) {
    const t=station.x/p.length+.5,current=evaluate(t),active=designs.find(({center,design})=>Math.abs(station.x-center)<=design.width/2+1e-6);
    const corners=profile(p,current,station.height,active?.design.depth??p.wheelArches.depth),ring:number[]=[];
    const cut=surfaceAtHeight(p,current,station.height);
    const exterior=(index:number,u:number):Point=>{
      const mirrored=index>=6,segment=mirrored?11-index:index,v=mirrored?1-u:u;
      const value=segment>cut.segment||segment===cut.segment&&v===1?[...cut.point] as Point:wheelSurfacePoint(p,current,segment,segment===cut.segment?v*cut.u:v);
      if(mirrored)value[2]=-value[2];return value;
    };
    for(let k=0;k<ringSize;k++) {
      const i=Math.floor(k/12),u=(k%12)/12,a=corners[i],b=corners[(i+1)%16];
      const profileIndex=i<5?i:i>=11?i-4:-1;
      const point=profileIndex>=0?exterior(profileIndex,u):i===7||i===8?surfaceProfilePoint(p,current,i===7?5:6,a,b,u):a.map((n,j)=>n+(b[j]-n)*u) as Point;
      const id=vertex(point,t,k/ringSize);
      if(preciseNormals&&profileIndex>=0){
        const mirrored=profileIndex>=6,segment=mirrored?11-profileIndex:profileIndex,v=mirrored?1-u:u;
        const clipped=segment>cut.segment,source=clipped?cut.segment:segment;
        const parameter=clipped?cut.u:segment===cut.segment?v*cut.u:v;
        // As extremidades conservam o tratamento dos fechamentos.
        if(t>1e-6&&t<1-1e-6){
          const n=wheelBodyNormal(p,t,source,parameter);normals[id*3]=n[0];normals[id*3+1]=n[1];normals[id*3+2]=mirrored?-n[2]:n[2];
        }
      }
      ring.push(id);
    }
    const previous=rings.at(-1);
    if(previous) for(let k=0;k<ringSize;k++) {
      const next=(k+1)%ringSize;
      const coplanar=Math.abs(station.x-unique[rings.length-1].x)<1e-6;
      const region=coplanar||[5,6,9,10].includes(Math.floor(k/12))?1:0;
      triangle(previous[k],previous[next],ring[k],region);triangle(previous[next],ring[next],ring[k],region);
    }
    rings.push(ring);
  }
  if(p.endCaps||p.endBezier||p.endSilhouette){
    appendEndCap(p,'front',rings[0],positions,vertex,triangle);
    appendEndCap(p,'rear',rings.at(-1)!,positions,vertex,triangle);
  }else for(const r of [0,rings.length-1]) {
    const s=evaluate(r===0?0:1),center=vertex([(s.t-.5)*p.length,(s.roof+p.floor)/2,0],s.t,.5),ring=rings[r];
    for(let k=0;k<ringSize;k++) {
      const a=ring[k],b=ring[(k+1)%ringSize];
      if(r===0) triangle(center,b,a);else triangle(center,a,b);
    }
  }
  // Nas pernas do arco, perfis vizinhos compartilham segmentos com amostragens
  // distintas. As junções livres podem incliná-los também em X.
  const byX=new Map<string,number[]>();
  for(let id=0;id<positions.length/3;id++) {
    const key=positions[id*3].toFixed(7),list=byX.get(key)??[];list.push(id);byX.set(key,list);
  }
  let stitched=indices;
  let stitchedRegions=regions;
  for(let pass=0;pass<8;pass++) {
  // A costura pode produzir triângulos colineares entre amostras da mesma perna.
  // Removê-los antes do Float32 evita faces sobrepostas criadas pelo arredondamento.
  const clean:number[]=[],cleanRegions:number[]=[],seen=new Set<string>();
  for(let i=0;i<stitched.length;i+=3){
    const [a,b,c]=stitched.slice(i,i+3),key=[a,b,c].sort((a,b)=>a-b).join(':');
    const ab=[0,1,2].map(j=>positions[b*3+j]-positions[a*3+j]),ac=[0,1,2].map(j=>positions[c*3+j]-positions[a*3+j]);
    const area=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);
    if(seen.has(key)||area<1e-10)continue;
    seen.add(key);clean.push(a,b,c);cleanRegions.push(stitchedRegions[i/3]);
  }
  stitched=clean;stitchedRegions=cleanRegions;

    const edgeKey=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
    const counts=new Map<string,number>();
    for(let i=0;i<stitched.length;i+=3) for(let e=0;e<3;e++) {
      const key=edgeKey(stitched[i+e],stitched[i+(e+1)%3]);counts.set(key,(counts.get(key)??0)+1);
    }
    const boundary=new Set<number>();
    for(const [key,count] of counts)if(count===1)key.split(':').forEach(id=>boundary.add(Number(id)));
    const output:number[]=[],outputRegions:number[]=[];let splits=0;
    for(let i=0;i<stitched.length;i+=3) {
      const face=stitched.slice(i,i+3);let split=false;
      for(let e=0;e<3&&!split;e++) {
        const a=face[e],b=face[(e+1)%3],c=face[(e+2)%3];
        if(counts.get(edgeKey(a,b))!==1) continue;
        const d=[0,1,2].map(j=>positions[b*3+j]-positions[a*3+j]),length2=d.reduce((n,v)=>n+v*v,0);
        const points:{id:number;t:number}[]=[];
        const candidates=Math.abs(positions[a*3]-positions[b*3])<=1e-8?(byX.get(positions[a*3].toFixed(7))??[]):boundary;
        for(const id of candidates) {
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
  return {positions:new Float32Array(positions),...(preciseNormals?{bodyNormals:new Float32Array(normals)}:{}),indices:new Uint32Array(stitched),uv:new Float32Array(uv),ringSize,rings:rings.length,regions:new Uint8Array(stitchedRegions)};
}
