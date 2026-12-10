import {resolveStyle,isBoundarySample} from './visual-language.ts';
import type {ResolvedStyle} from './visual-language.ts';
import {endBoundaryJet} from './end-boundary.ts';
import {evaluateBezier,evaluatePhysical} from './bezier.ts';
import type {Project,ProfilePointId} from './project.ts';
type Point=[number,number,number];
export function endArcPoint(end:'front'|'rear',a:Point,b:Point,u:number,depth:number):Point {
  const bow=4*u*(1-u)*depth;
  return [a[0]+(b[0]-a[0])*u+(end==='front'?-bow:bow),a[1]+(b[1]-a[1])*u,u===.5&&Math.abs(a[2]+b[2])<1e-7?0:a[2]+(b[2]-a[2])*u];
}
const profileIds:ProfilePointId[]=['roof-center','roof-edge','shoulder','widest','rocker','underbody'];
function rowStyle(p:Project,end:'front'|'rear',row:number):ResolvedStyle|undefined{
 if(isBoundarySample(p))return undefined;const i=Math.max(1,Math.min(5,Math.floor(row/12))),q=Math.max(0,Math.min(1,(row-i*12)/12)),a=resolveStyle(p,profileIds[i],end==='front'?0:1,end),b=resolveStyle(p,profileIds[Math.min(5,i+1)],end==='front'?0:1,end);if(!a&&!b)return undefined;const base=a??b!,A=a??{...base,continuityLevel:0,influence:0},B=b??{...base,continuityLevel:0,influence:0};
 const w=q*q*q*(10+q*(-15+6*q));return Object.fromEntries(Object.keys(A).map(k=>[k,typeof A[k as keyof ResolvedStyle]==='number'?(A[k as keyof ResolvedStyle] as number)+((B[k as keyof ResolvedStyle] as number)-(A[k as keyof ResolvedStyle] as number))*w:w<.5?A[k as keyof ResolvedStyle]:B[k as keyof ResolvedStyle]])) as unknown as ResolvedStyle;
}
function arcDepth(p:Project,end:'front'|'rear',line:ProfilePointId){const s=resolveStyle(p,line,end==='front'?0:1,end);return p.endCaps?.[end]?.[line]??(s&&s.continuityLevel>0?s.convexity*s.transitionWidth*.6:0);}
function styledArc(p:Project,end:'front'|'rear',row:number,a:Point,b:Point,u:number,depth:number):Point{
 const point=endArcPoint(end,a,b,u,depth),s=rowStyle(p,end,row);if(!s)return point;
 const span=Math.max(1,Math.abs(a[2]-b[2])),fraction=Math.max(.025,Math.min(.3,s.transitionWidth/span)),t=Math.max(0,Math.min(1,Math.min(u,1-u)/fraction)),plateau=t*t*t*(10+t*(-15+6*t)),bow=4*u*(1-u),shape=bow*(1-s.planarity)+plateau*s.planarity;
 point[0]+=(end==='front'?-1:1)*depth*(shape-bow);return point;
}
export function endCurveBase(p:Project,end:'front'|'rear',line:ProfilePointId,a:Point,b:Point,u:number):Point{return styledArc(p,end,profileIds.indexOf(line)*12,a,b,u,arcDepth(p,end,line));}
function alignBoundary(p:Project,end:'front'|'rear',row:number,u:number,evaluate:(u:number)=>Point):Point{
 const value=evaluate(u),s=rowStyle(p,end,row);if(!s||s.continuityLevel<=0)return value;
 const side=u<=.5?0:1,span=Math.max(1,Math.abs(evaluate(0)[2]-evaluate(1)[2])),radius=Math.max(.02,Math.min(.24,s.transitionWidth/span)),distance=side?1-u:u;if(distance>=radius)return value;
 const e=1e-5,a=evaluate(side),b=evaluate(side?1-e:e),c=evaluate(side?1-2*e:2*e),original=a.map((v,j)=>(-3*v+4*b[j]-c[j])/(2*e)),second=a.map((v,j)=>(v-2*b[j]+c[j])/(e*e)),jet=endBoundaryJet(p,end,row),speed=Math.hypot(...original),baseSpeed=Math.hypot(...jet.first)||1,scale=speed/baseSpeed,t=distance/radius,h1=t-6*t**3+8*t**4-3*t**5,h2=.5*t*t-1.5*t**3+1.5*t**4-.5*t**5;
 const tangentWeight=Math.min(1,s.continuityLevel),curvatureWeight=Math.max(0,s.continuityLevel-1);
 return value.map((v,j)=>{const mirror=side&&j===2?-1:1,target=jet.first[j]*mirror*scale,curvature=jet.second[j]*mirror*scale*scale;return v+(target-original[j])*radius*h1*tangentWeight+(curvature-second[j])*radius*radius*h2*curvatureWeight;}) as Point;
}
export function endLinePoint(p:Project,end:'front'|'rear',line:ProfilePointId,a:Point,b:Point,u:number):Point {
 const index=profileIds.indexOf(line),evaluate=(v:number)=>{const point=rawEndLinePoint(p,end,line,a,b,v);return index<1?point:meridianOffset(p,end,(index-1)/4,v,point);};return alignBoundary(p,end,index*12,u,evaluate);
}
function rawEndLinePoint(p:Project,end:'front'|'rear',line:ProfilePointId,a:Point,b:Point,u:number):Point {
  const curve=p.endBezier?.[end]?.[line],base=(t:number)=>endCurveBase(p,end,line,a,b,t);
  if(curve)return evaluatePhysical(curve,u,base,[0,1],[end==='front'?-1:1,1]);
  return base(u);
}
function meridianOffset(p:Project,end:'front'|'rear',t:number,u:number,point:Point):Point{
  const delta=evaluateBezier(p.endSilhouette?.[end],t),weight=4*u*(1-u);
  return [point[0]+(end==='front'?-1:1)*delta[0]*weight,point[1]+delta[1]*weight,point[2]];
}
function rawCapSurfacePoint(p:Project,end:'front'|'rear',row:number,u:number,a:Point,b:Point,anchor:(index:number)=>Point,includeSilhouette=true):Point{
  const ids:ProfilePointId[]=['roof-center','roof-edge','shoulder','widest','rocker','underbody'];
  const segment=Math.min(4,Math.floor(row/12)),t=(row-segment*12)/12,smooth=t*t*(3-2*t),flow=rowStyle(p,end,row)?Math.min(1,rowStyle(p,end,row)!.continuityLevel):p.endFlow?.[end]??0;
  const mix=(value:(i:number)=>number)=>{
    const l=value(segment),r=value(segment+1);if(flow===0)return l*(1-smooth)+r*smooth;
    const before=value(Math.max(1,segment-1)),after=value(Math.min(5,segment+2));
    const m0=segment===1?r-l:(r-before)/2,m1=segment===4?r-l:(after-l)/2;
    const cubic=(2*t**3-3*t*t+1)*l+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*r+(t**3-t*t)*m1;
    return (l*(1-smooth)+r*smooth)*(1-flow)+cubic*flow;
  };
  const point=styledArc(p,end,row,a,b,u,mix(i=>arcDepth(p,end,ids[i])));
  const offsets=new Map<number,Point>();
  const offset=(i:number):Point=>{
    let value=offsets.get(i);if(value)return value;
    const pa=anchor(i),pb:Point=[pa[0],pa[1],-pa[2]],raw=endCurveBase(p,end,ids[i],pa,pb,u),final=rawEndLinePoint(p,end,ids[i],pa,pb,u);
    value=final.map((v,j)=>v-raw[j]) as Point;offsets.set(i,value);return value;
  };
  for(let j=0;j<3;j++)point[j]+=mix(i=>offset(i)[j]);
  return includeSilhouette?meridianOffset(p,end,(row-12)/48,u,point):point;
}
export function capSurfacePoint(p:Project,end:'front'|'rear',row:number,u:number,a:Point,b:Point,anchor:(index:number)=>Point,includeSilhouette=true):Point{
 return alignBoundary(p,end,row,u,t=>rawCapSurfacePoint(p,end,row,t,a,b,anchor,includeSilhouette));
}
// Cada faixa une um ponto do perfil à sua contraparte simétrica. As bordas
// reutilizam os vértices da lateral; os polos colapsados formam leques sem rasgos.
export function appendEndCap(p:Project,end:'front'|'rear',ring:number[],positions:number[],
  vertex:(point:Point,u:number,v:number)=>number,triangle:(a:number,b:number,c:number)=>void) {
  const columns=24,rows:number[][]=[];
  const pointAt=(row:number):Point=>point(ring[row]);
  const point=(id:number):Point=>[positions[id*3]*1000,positions[id*3+1]*1000,positions[id*3+2]*1000];
  for(let row=12;row<=60;row++){
    const a=point(ring[row]),b=point(ring[(ring.length-row)%ring.length]);
    const current=Array.from({length:columns+1},(_,column)=>row===12?ring[column<=12?12-column:ring.length-(column-12)]:column===0?ring[row]:column===columns?ring[(ring.length-row)%ring.length]:
      vertex(capSurfacePoint(p,end,row,column/columns,a,b,i=>pointAt(i*12)),end==='front'?0:1,column/columns));
    const previous=rows.at(-1);
    if(previous)for(let column=0;column<columns;column++){
      const a=previous[column],b=current[column],c=previous[column+1],d=current[column+1];
      if(end==='front'){triangle(a,c,b);triangle(c,d,b);}else{triangle(a,b,c);triangle(c,b,d);}
    }
    rows.push(current);
  }
  const arc=rows.at(-1)!,floorStart=ring.length===192?84:60;
  for(let column=0;column<columns;column++){
    const a=arc[column],b=ring[floorStart+column],c=arc[column+1],d=ring[floorStart+column+1];
    if(end==='front'){triangle(a,c,b);triangle(c,d,b);}else{triangle(a,b,c);triangle(c,b,d);}
  }

}
