import {windowSurfacePoint} from './geometry.ts';
import {windowControlCurves,windowOutlines} from './side-windows.ts';
import {pointInPolygon,polygonArea,simplePolygon} from './polygon.ts';
import type {Project} from './project.ts';
import type {Vec2} from './bezier.ts';
interface Region{id:string;material:number;polygon:Vec2[]}
export function windowSurfaceCoordinates(p:Project,point:Vec2,initial:Vec2):Vec2{
  let q:Vec2=[...initial];
  for(let i=0;i<24;i++){
    const a=windowSurfacePoint(p,q),b=windowSurfacePoint(p,[q[0]+1e-4,q[1]]),c=windowSurfacePoint(p,[q[0],q[1]+1e-4]),dx=point[0]-a[0],dy=point[1]-a[1];
    if(Math.hypot(dx,dy)<.001)break;
    const ax=(b[0]-a[0])/1e-4,ay=(b[1]-a[1])/1e-4,bx=(c[0]-a[0])/1e-4,by=(c[1]-a[1])/1e-4,den=ax*by-ay*bx;
    if(Math.abs(den)<1e-6)break;
    const du=(dx*by-dy*bx)/den,dv=(ax*dy-ay*dx)/den,error=Math.hypot(dx,dy);
    let improved=false;
    for(let gain=1;gain>=1/128;gain/=2){
      const candidate:Vec2=[Math.max(.001,Math.min(.999,q[0]+du*gain)),Math.max(.001,Math.min(.999,q[1]+dv*gain))],value=windowSurfacePoint(p,candidate);
      if(Math.hypot(point[0]-value[0],point[1]-value[1])>=error)continue;
      q=candidate;improved=true;break;
    }
    if(!improved)break;
  }return q;
}
export function uniformWindowRegions(p:Project,regions:Region[],ringSize:number):Region[]{
  if(!p.refinement)return regions;
  const w=p.sideWindows!,start=w.followCabin?p.layout.cabinStart:w.start,end=w.followCabin?p.layout.cabinEnd:w.end,base=(w.band==='greenhouse'?1:2)*12/ringSize,step=12/ringSize;
  const result=regions.map(r=>({...r,polygon:r.polygon.map(q=>[...q] as Vec2)}));
  for(const outer of regions.filter(r=>r.material===2)){
    const side=outer.id.includes('trim--1-')?-1:1,local=([u,v]:Vec2):Vec2=>[(u-start)/(end-start),((side===1?v:1-v)-base)/step],map=([u,v]:Vec2):Vec2=>[start+u*(end-start),side===1?base+v*step:1-base-v*step];
    const points=outer.polygon.map(q=>{const a=windowSurfacePoint(p,local(q));return [a[0],a[1]] as Vec2;}),sign=polygonArea(points)>0?1:-1;
    const lines=points.map((a,i)=>{const b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);return {a:-dy/length*sign,b:dx/length*sign,c:(-dy*a[0]+dx*a[1])/length*sign+w.trimWidth};});
    const inset=lines.map((b,i)=>{const a=lines[(i+lines.length-1)%lines.length],den=a.a*b.b-b.a*a.b;return [(a.c*b.b-b.c*a.b)/den,(a.a*b.c-b.a*a.c)/den] as Vec2;});
    if(inset.some(q=>q.some(v=>!Number.isFinite(v))||!pointInPolygon(q,points))||!simplePolygon(inset))continue;
    const target=result.find(r=>r.id===outer.id.replace('window-trim','window-glass'))!;
    const polygon=inset.map((q,i)=>map(windowSurfaceCoordinates(p,q,local(target.polygon[i]))));
    if(simplePolygon(polygon)&&polygon.every(q=>pointInPolygon(q,outer.polygon)))target.polygon=polygon;
  }return result;
}
export function regularizeWindowPillar(p:Project):Project{
  if(!p.sideWindows?.enabled||p.sideWindows.count!==2)return p;
  const curves=windowControlCurves(p).map(c=>structuredClone(c));
  const edge=curves.map((curve,pane)=>{
    const points=curve.knots.map(k=>windowSurfacePoint(p,k.value)),extreme=pane===0?Math.max(...points.map(q=>q[0])):Math.min(...points.map(q=>q[0]));let score=-1,best=0;
    for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],value=Math.abs(a[1]-b[1])/(1+Math.abs((a[0]+b[0])/2-extreme)/60);if(value>score){score=value;best=i;}}
    return {i:best,a:points[best],b:points[best+1]};
  });
  const low=Math.max(...edge.map(e=>Math.min(e.a[1],e.b[1]))),high=Math.min(...edge.map(e=>Math.max(e.a[1],e.b[1])));
  if(high-low<80)return p;
  const x=(e:typeof edge[number],y:number)=>e.a[0]+(e.b[0]-e.a[0])*(y-e.a[1])/(e.b[1]-e.a[1]),lo=(x(edge[0],low)+x(edge[1],low))/2,hi=(x(edge[0],high)+x(edge[1],high))/2,length=Math.hypot(hi-lo,high-low),nx=(high-low)/length,ny=-(hi-lo)/length,center=nx*lo+ny*low,width=p.sideWindows.pillarB;
  curves.forEach((curve,pane)=>{
    const e=edge[pane],constant=center+(pane===0?-1:1)*width/2;
    for(const i of [e.i,e.i+1]){const k=curve.knots[i],world=windowSurfacePoint(p,k.value),value=windowSurfaceCoordinates(p,[(constant-ny*world[1])/nx,world[1]],k.value),delta=value.map((v,j)=>v-k.value[j]);for(const field of ['value','incoming','outgoing'] as const)k[field]=k[field].map((v,j)=>v+delta[j]) as Vec2;}
    const a=curve.knots[e.i],b=curve.knots[e.i+1],wa=windowSurfacePoint(p,a.value),wb=windowSurfacePoint(p,b.value);
    for(const [k,field,t] of [[a,'outgoing',1/3],[b,'incoming',2/3]] as const){const y=wa[1]+(wb[1]-wa[1])*t;k[field]=windowSurfaceCoordinates(p,[(constant-ny*y)/nx,y],k[field]);}
    const first=curve.knots[0],last=curve.knots.at(-1)!;if(e.i+1===curve.knots.length-1){first.value=[...last.value];first.incoming=[...last.incoming];}else if(e.i===0){last.value=[...first.value];last.outgoing=[...first.outgoing];}
  });
  const next={...p,sideWindows:{...p.sideWindows,contours:Object.fromEntries(curves.map((curve,i)=>[String(i),curve]))}};
  try{windowOutlines(next,next.sideWindows);return next;}catch{return p;}
}
