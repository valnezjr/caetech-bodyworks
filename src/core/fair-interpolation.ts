import {blendBezier,controlU} from './bezier.ts';
import type {BezierCurve} from './bezier.ts';
import type {Section} from './project.ts';
// Hermite com tangentes harmônicas ponderadas pelos intervalos: C1 entre
// amostras, sem criar novos máximos/mínimos entre os pontos de autoria.
export function fairSlope(stations:number[],values:number[],i:number):number{
  const secant=(j:number)=>(values[j+1]-values[j])/(stations[j+1]-stations[j]);
  if(i===0)return secant(0);if(i===values.length-1)return secant(i-1);
  const left=secant(i-1),right=secant(i);if(left*right<=0)return 0;
  const a=stations[i]-stations[i-1],b=stations[i+1]-stations[i],w1=2*b+a,w2=b+2*a;
  return (w1+w2)/(w1/left+w2/right);
}
export function fairInterpolate(stations:number[],values:number[],i:number,t:number):number{
  const span=stations[i+1]-stations[i];
  return (2*t**3-3*t*t+1)*values[i]+(t**3-2*t*t+t)*span*fairSlope(stations,values,i)+(-2*t**3+3*t*t)*values[i+1]+(t**3-t*t)*span*fairSlope(stations,values,i+1);
}
export function fairProfileBlend(sections:Section[],index:number,t:number,segment:number):BezierCurve{
  const a=sections[index].profileBezier?.[segment],b=sections[index+1].profileBezier?.[segment];
  if(t===0&&a)return a;if(t===1&&b)return b;
  const curves=sections.map(s=>s.profileBezier?.[segment]),template=curves.find(c=>c!==undefined);
  if(!template)return blendBezier(a,b,t);
  const compatible=curves.every(c=>!c||c.knots.length===template.knots.length&&c.basis===template.basis&&c.knots.every((k,i)=>k.u===template.knots[i].u&&controlU(c,i,'incoming')===controlU(template,i,'incoming')&&controlU(c,i,'outgoing')===controlU(template,i,'outgoing')));
  if(!compatible)return blendBezier(a,b,t);
  const result=structuredClone(template),stations=sections.map(s=>s.t);
  result.knots.forEach((k,i)=>{
    for(const field of ['value','incoming','outgoing'] as const){k[field]=[0,1].map(j=>fairInterpolate(stations,curves.map(c=>c?.knots[i][field][j]??0),index,t)) as [number,number];}
    if(curves.some(c=>c?.knots[i].axial))k.axial=Object.fromEntries((['value','incoming','outgoing'] as const).map(field=>[field,fairInterpolate(stations,curves.map(c=>c?.knots[i].axial?.[field]??0),index,t)])) as NonNullable<typeof k.axial>;
  });return result;
}
