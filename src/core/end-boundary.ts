import type {Project} from './project.ts';
import {sampleSection,sectionPoints,surfaceProfilePoint} from './geometry.ts';
import {cachedGeometry} from './geometry-cache.ts';
import {markBoundarySample} from './visual-language.ts';
export function endBoundaryJet(p:Project,end:'front'|'rear',row:number){
 return cachedGeometry(p,`boundary-jet:${end}:${row}`,()=>{
  const clean=cachedGeometry(p,'boundary-source',()=>markBoundarySample({...p,endCaps:undefined,endBezier:undefined,endSilhouette:undefined}));
  const e=.0005,point=(distance:number)=>{const s=sampleSection(clean,end==='front'?distance:1-distance),corners=sectionPoints(clean,s),i=Math.min(5,Math.floor(row/12)),u=(row-i*12)/12;return surfaceProfilePoint(clean,s,i,corners[i],corners[(i+1)%12],u);};
  const a=point(0),b=point(e),c=point(2*e);return {first:a.map((v,j)=>(3*v-4*b[j]+c[j])/(2*e)),second:a.map((v,j)=>(v-2*b[j]+c[j])/(e*e))};
 });
}
