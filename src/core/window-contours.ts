import {evaluateBezier} from './bezier.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
export function contourFromCorners(points:Vec2[]):BezierCurve{
  const knots=[...points,points[0]].map((value,i)=>{const previous=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];return {u:i/points.length,value:[...value] as Vec2,incoming:value.map((v,j)=>v+(previous[j]-v)/3) as Vec2,outgoing:value.map((v,j)=>v+(next[j]-v)/3) as Vec2};});
  return {density:0,knots};
}
export function flattenWindowContour(curve:BezierCurve,tolerance=.0015,maxDepth=3):Vec2[]{
  const points:Vec2[]=[];
  const append=(lo:number,hi:number,depth:number)=>{
    const a=evaluateBezier(curve,lo),b=evaluateBezier(curve,hi),dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    const deviation=Math.max(...[.25,.5,.75].map(t=>{const q=evaluateBezier(curve,lo+(hi-lo)*t);return Math.abs(dx*(q[1]-a[1])-dy*(q[0]-a[0]))/length;}));
    if(deviation>tolerance&&depth<maxDepth){const mid=(lo+hi)/2;append(lo,mid,depth+1);append(mid,hi,depth+1);}else points.push(a);
  };
  for(let i=0;i<curve.knots.length-1;i++)append(curve.knots[i].u,curve.knots[i+1].u,0);
  return points.filter((q,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];return Math.abs((q[0]-a[0])*(b[1]-q[1])-(q[1]-a[1])*(b[0]-q[0]))>1e-10;});
}
