import {emptyCurve} from './bezier.ts';
import type {Vec2} from './bezier.ts';
import type {Project} from './project.ts';
import {sectionPoints,surfaceProfilePoint} from './geometry.ts';

// Autoria nos controles Bézier já existentes, sem deformador oculto no renderer.
// Centro com tangente horizontal; as duas faixas usam a mesma tangente na borda.
export function roundCanopyProfiles(p:Project):Project{
 const smooth=(x:number)=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q);};
 return {...p,sections:p.sections.map(s=>{
  const weight=smooth((s.t-.265)/.105)*smooth((.615-s.t)/.13),corners=sectionPoints(p,s);
  const edge:Vec2=[(corners[2][1]-corners[0][1])*.8,corners[2][2]*.3];
  const profiles=Array.from({length:5},()=>emptyCurve());
  if(weight)for(const segment of [0,1]){
   const sample=(u:number)=>surfaceProfilePoint(p,s,segment,corners[segment],corners[segment+1],u),epsilon=1e-5;
   const derivative=(end:number):Vec2=>{const a=sample(end?1-epsilon:0),b=sample(end?1:epsilon);return [(b[1]-a[1])/epsilon,(b[2]-a[2])/epsilon];};
   const start=derivative(0),end=derivative(1),desiredStart:Vec2=segment===0?[0,corners[1][2]*1.5]:edge,desiredEnd:Vec2=segment===0?edge:end;
   profiles[segment].knots[0].outgoing=desiredStart.map((v,j)=>(v-start[j])*weight/3) as Vec2;
   profiles[segment].knots[1].incoming=desiredEnd.map((v,j)=>(-(v-end[j])*weight/3)||0) as Vec2;
  }
  return {...s,profileBezier:profiles};
 })};
}
