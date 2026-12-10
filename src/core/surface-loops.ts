import {roundSurfacePolygon} from './surface-rounding.ts';
import {sampleSection,wheelSurfacePoint,deformBodyPoint} from './geometry.ts';
import type {Project} from './project.ts';
import {parseBezier} from './bezier.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
import {contourFromCorners,flattenWindowContour} from './window-contours.ts';
import {simplePolygon,polygonArea,convexPieces} from './polygon.ts';
export interface SurfaceLoop {id:string;name:string;kind:'window'|'panel';enabled:boolean;mirror:boolean;centerSymmetry?:boolean;cornerRadii?:number[];visible:boolean;width:number;depth:number;contour:BezierCurve}
export type SurfacePoint=Vec2;
// Coordenada transversal canônica: 0 no centro do teto, ±1 Greenhouse,
// ±2 Beltline, ±3 Shoulder, ±4 Rocker. Independe da resolução/caixas.
export function surfacePoint(p:Project,[u,v]:SurfacePoint):[number,number,number]{
 const s=sampleSection(p,u),a=Math.abs(v),segment=Math.min(4,Math.floor(a)),q=wheelSurfacePoint(p,s,segment,a-segment);
 q[2]*=v<0?-1:1;return deformBodyPoint(p,q);
}
export function surfaceLoopCurve(loop:SurfaceLoop):BezierCurve{
 if(!loop.centerSymmetry)return loop.contour;
 const knots=structuredClone(loop.contour.knots.slice(0,-1)),reflect=([u,v]:SurfacePoint):SurfacePoint=>[u,-v];
 knots[0].incoming=reflect(knots[0].outgoing);knots.at(-1)!.outgoing=reflect(knots.at(-1)!.incoming);
 const opposite=knots.slice(1,-1).reverse().map(k=>({...k,value:reflect(k.value),incoming:reflect(k.outgoing),outgoing:reflect(k.incoming)}));
 const full=[...knots,...opposite];return {...loop.contour,knots:[...full,structuredClone(full[0])].map((k,i)=>({...k,u:i/full.length}))};
}
export function symmetricSurfacePoints(points:SurfacePoint[]):SurfacePoint[]{
 if(points.length<3)throw new Error('Desenhe pelo menos três pontos na metade do vidro.');
 const result=points.map(q=>[...q] as SurfacePoint);result[0][1]=0;
 const last=result.at(-1)!;if(Math.abs(last[1])<.12)last[1]=0;else result.push([last[0],0]);
 return result;
}
export function surfaceCorners(loop:SurfaceLoop){
 const points=surfaceLoopCurve(loop).knots.slice(0,-1).map(k=>k.value),half=loop.cornerRadii??[],radii=loop.centerSymmetry?[...half,...half.slice(1,-1).reverse()]:half;
 const keep=points.map((c,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length],x=c[0]-a[0],y=c[1]-a[1],u=b[0]-c[0],v=b[1]-c[1];return Math.abs(x*v-y*u)>1e-10||x*u+y*v<0;});
 return {points:points.filter((_,i)=>keep[i]),radii:radii.filter((_,i)=>keep[i])};
}
export function loopPolygon(loop:SurfaceLoop,p?:Project):SurfacePoint[]{
 if(p&&loop.cornerRadii){const {points,radii}=surfaceCorners(loop);return roundSurfacePolygon(points,radii,q=>surfacePoint(p,q)).polygon;}
 return flattenWindowContour(surfaceLoopCurve(loop),.0005,4);
}
export function createSurfaceLoop(points:SurfacePoint[],kind:SurfaceLoop['kind'],name:string,id:string,mirror=false,centerSymmetry=false):SurfaceLoop{
 if(centerSymmetry)points=symmetricSurfacePoints(points);
 return parseSurfaceLoops([{id,name,kind,mirror,...(centerSymmetry?{centerSymmetry:true}:{}),cornerRadii:points.map(()=>kind==='window'?18:12),enabled:true,visible:true,width:kind==='window'?6:3,depth:kind==='window'?1:8,contour:contourFromCorners(points)}])[0];
}
export function parseSurfaceLoops(input:unknown):SurfaceLoop[]{
 if(!Array.isArray(input)||input.length>24)throw new Error('São permitidos até 24 contornos de superfície.');
 const number=(v:unknown,min:number,max:number)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new Error('Dimensão do contorno fora do limite.');return v;};
 const boolean=(v:unknown)=>{if(typeof v!=='boolean')throw new Error('Estado do contorno inválido.');return v;};
 const loops=input.map((value):SurfaceLoop=>{
  if(!value||typeof value!=='object')throw new Error('Contorno de superfície inválido.');const v=value as SurfaceLoop;
  if(!['window','panel'].includes(v.kind)||typeof v.id!=='string'||!v.id.trim()||v.id.length>80||typeof v.name!=='string'||!v.name.trim()||v.name.length>80)throw new Error('Nome ou tipo do contorno inválido.');
  const contour=parseBezier(v.contour),first=contour.knots[0],last=contour.knots.at(-1)!;
  if(contour.knots.length<4||first.value.some((x,j)=>Math.abs(x-last.value[j])>1e-8))throw new Error('Feche o contorno com pelo menos três pontos.');
  if(v.cornerRadii!==undefined&&(!Array.isArray(v.cornerRadii)||v.cornerRadii.length!==contour.knots.length-1))throw new Error('Defina um raio para cada canto.');
  const loop={...(v.cornerRadii===undefined?{}:{cornerRadii:v.cornerRadii.map(r=>number(r,0,1000))}),...(v.centerSymmetry===undefined?{}:{centerSymmetry:boolean(v.centerSymmetry)}),id:v.id,name:v.name,kind:v.kind,enabled:boolean(v.enabled),mirror:boolean(v.mirror),visible:boolean(v.visible),width:number(v.width,1,v.kind==='window'?35:30),depth:number(v.depth,v.kind==='panel'?3:0,30),contour};
  if(loop.centerSymmetry){
   const arc=contour.knots.slice(0,-1),sign=Math.sign(arc.find(k=>Math.abs(k.value[1])>1e-8)?.value[1]??0);
   if(loop.mirror||!sign||Math.abs(arc[0].value[1])>1e-8||Math.abs(arc.at(-1)!.value[1])>1e-8||arc.some(k=>k.value[1]*sign<0))throw new Error('A metade simétrica deve começar e terminar no centro e permanecer no mesmo lado.');
  }
  const poly=loopPolygon(loop);
  if(poly.some(([u,v])=>u<.003||u>.997||Math.abs(v)>4.8)||!simplePolygon(poly)||Math.abs(polygonArea(poly))<.0001)throw new Error('O contorno cruza a si mesmo ou sai da superfície editável.');
  if(loop.mirror&&poly.some(q=>q[1]*poly[0][1]<=.0001))throw new Error('Um contorno espelhado precisa permanecer em um lado da carroceria.');
  return loop;
 });
 if(new Set(loops.map(l=>l.id)).size!==loops.length)throw new Error('Identificadores de contorno repetidos.');
 const instances=loops.filter(l=>l.enabled).flatMap(l=>[loopPolygon(l),...(l.mirror?[loopPolygon(l).map(([u,v]):Vec2=>[u,-v])]:[])].map(poly=>({loop:l,poly})));
 const cross=(a:Vec2,b:Vec2,c:Vec2)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const overlap=(a:Vec2[],b:Vec2[])=>{
  const boxes=[a,b].map(poly=>[Math.min(...poly.map(q=>q[0])),Math.max(...poly.map(q=>q[0])),Math.min(...poly.map(q=>q[1])),Math.max(...poly.map(q=>q[1]))]);
  if(boxes[0][1]<=boxes[1][0]+1e-10||boxes[1][1]<=boxes[0][0]+1e-10||boxes[0][3]<=boxes[1][2]+1e-10||boxes[1][3]<=boxes[0][2]+1e-10)return false;
  for(const first of convexPieces(a))for(const second of convexPieces(b)){
   let clipped=first;const sign=polygonArea(second)>0?1:-1;
   second.forEach((x,i)=>{const y=second[(i+1)%second.length],result:Vec2[]=[];
    clipped.forEach((p,j)=>{const q=clipped[(j+1)%clipped.length],da=cross(x,y,p)*sign,db=cross(x,y,q)*sign;if(da>=-1e-12)result.push(p);if(da*db<0){const t=da/(da-db);result.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});clipped=result;
   });
   if(clipped.length>=3&&Math.abs(polygonArea(clipped))>1e-8)return true;
  }return false;
 };
 for(let i=0;i<instances.length;i++)for(let j=i+1;j<instances.length;j++){
  const a=instances[i],b=instances[j];if(a.loop.kind!==b.loop.kind)continue;
  if(overlap(a.poly,b.poly))throw new Error('Contornos do mesmo tipo não podem se sobrepor.');
 }
 return loops;
}

export function insertSurfaceCorner(loop:SurfaceLoop,index:number):SurfaceLoop{
 const points=loop.contour.knots.slice(0,-1).map(k=>k.value);
 if(!Number.isInteger(index)||index<0||index>=points.length||points.length>=39||loop.centerSymmetry&&index===points.length-1)throw new Error('Escolha um trecho editável com espaço para um novo ponto.');
 const next=points[(index+1)%points.length],value=points[index].map((v,j)=>(v+next[j])/2) as SurfacePoint;points.splice(index+1,0,value);
 const radii=loop.cornerRadii?.slice();radii?.splice(index+1,0,(radii[index]+radii[(index+1)%radii.length])/2);
 return parseSurfaceLoops([{...loop,contour:contourFromCorners(points),...(radii?{cornerRadii:radii}:{})}])[0];
}
export function removeSurfaceCorners(loop:SurfaceLoop,selected:number[]):SurfaceLoop{
 const original=loop.contour.knots.slice(0,-1),remove=new Set(selected);
 if([...remove].some(i=>!Number.isInteger(i)||i<0||i>=original.length)||original.length-remove.size<3||loop.centerSymmetry&&(remove.has(0)||remove.has(original.length-1)))throw new Error('Preserve pelo menos três pontos e as extremidades da simetria.');
 return parseSurfaceLoops([{...loop,contour:contourFromCorners(original.filter((_,i)=>!remove.has(i)).map(k=>k.value)),...(loop.cornerRadii?{cornerRadii:loop.cornerRadii.filter((_,i)=>!remove.has(i))}:{})}])[0];
}
