import {emptyCurve,evaluateBezier} from './bezier.ts';
import type {BezierCurve} from './bezier.ts';
import {fenderFalloff} from './wheel-design.ts';
import type {WheelDesign} from './wheel-design.ts';
type Fender=WheelDesign['fender'];
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function defaultFenderContour():BezierCurve{return emptyCurve([0,.25,.5,.75,1]);}
export function normalizeFenderContour(curve:BezierCurve):BezierCurve{
  const result=structuredClone(curve);
  for(const knot of result.knots)for(const field of ['value','incoming','outgoing'] as const)knot[field]=knot[field].map(v=>clamp(v,-120,120)) as [number,number];
  return result;
}
export function normalizeFenderProfile(curve:BezierCurve,preserveRim=true):BezierCurve{
  const result=structuredClone(curve);
  for(const knot of result.knots)for(const field of ['value','incoming','outgoing'] as const)knot[field]=[clamp(knot[field][0],0,135),0];
  if(preserveRim)result.knots[0].value=[100,0];
  result.knots.at(-1)!.value=[0,0];
  return result;
}
export function defaultFenderProfile(f:Fender):BezierCurve{
  const curve=emptyCurve([0,.25,.5,.75,1]),at=(u:number)=>100*fenderFalloff(f,u,1);
  curve.knots.forEach((k,i)=>{
    const lo=Math.max(0,k.u-1e-5),hi=Math.min(1,k.u+1e-5),slope=(at(hi)-at(lo))/(hi-lo),height=at(k.u);
    k.value=[height,0];k.incoming=[height-slope*(k.u-(curve.knots[i-1]?.u??k.u))/3,0];
    k.outgoing=[height+slope*((curve.knots[i+1]?.u??k.u)-k.u)/3,0];
  });
  return normalizeFenderProfile(curve,f.preserveRim!==false);
}
export function fenderProfileAt(f:Fender,u:number,v:number):number{
  const global=f.profileBezier?evaluateBezier(f.profileBezier,v)[0]/100:fenderFalloff(f,v,1);
  if(v===0&&f.preserveRim!==false)return 1;
  const sections=f.sections,index=sections.findIndex((s,i)=>i<sections.length-1&&u<=sections[i+1].u);
  const a=sections[index<0?sections.length-2:index],b=sections[index<0?sections.length-1:index+1];
  const left=a.profileBezier?evaluateBezier(a.profileBezier,v)[0]/100:global,right=b.profileBezier?evaluateBezier(b.profileBezier,v)[0]/100:global;
  const q=clamp((u-a.u)/(b.u-a.u),0,1),blend=q*q*q*(10+q*(-15+6*q));
  return left+(right-left)*blend;
}
