import {sampleSection,sectionPoints,surfaceProfilePoint,endSilhouettePoint} from './geometry.ts';
import {endLinePoint} from './end-caps.ts';
import {parseProject} from './project.ts';
import type {Project,ProfilePointId} from './project.ts';
import {withGeometryCache} from './geometry-cache.ts';
export interface ConstrainedEdit {project:Project;limited:boolean}
// Proteções locais de autoria, sem regenerar toda a malha a cada movimento.
// Não substituem uma análise geral de auto-interseções.
export function shapePenalty(p:Project):number {
  return withGeometryCache(()=>computeShapePenalty(p));
}
function computeShapePenalty(p:Project):number {
  let penalty=0;
  const excess=(value:number)=>{if(value>0)penalty+=value*value;};
  const stations=new Set(Array.from({length:33},(_,i)=>i/32));
  p.sections.forEach(s=>stations.add(s.t));
  for(const curve of [...Object.values(p.designBezier??{}),...Object.values(p.transitionBezier??{})])curve?.knots.forEach(k=>stations.add(k.u));
  let previous:ReturnType<typeof sectionPoints>|undefined,last=0;
  for(const t of [...stations].sort((a,b)=>a-b)){
    const s=sampleSection(p,t),corners=sectionPoints(p,s),points=corners.map((point,i)=>i<5?surfaceProfilePoint(p,s,i,point,corners[i+1],0):point);
    // O ombro pode subir acima do capô. Ordem de altura não prova cruzamento.
    // Mantemos o vão inferior e verificamos o perfil transversal amostrado.
    excess(20-points[4][1]+points[5][1]);
    const profile=points.flatMap((point,i)=>i<5
      ?[0,.25,.5,.75].map(u=>surfaceProfilePoint(p,s,i,corners[i],corners[i+1],u)):[point]);
    const turn=(a:number[],b:number[],c:number[])=>(b[2]-a[2])*(c[1]-a[1])-(b[1]-a[1])*(c[2]-a[2]);
    for(let i=0;i<profile.length-1;i++)for(let j=i+2;j<profile.length-1;j++){
      const a=profile[i],b=profile[i+1],c=profile[j],d=profile[j+1];
      if(turn(a,b,c)*turn(a,b,d)<-1e-6&&turn(c,d,a)*turn(c,d,b)<-1e-6)penalty+=1e6;
    }
    for(let i=0;i<6;i++){
      const point=points[i];
      excess(p.floor-80-point[1]);
      if(i>0)excess(60-point[2]);
      if(previous){const span=Math.max(1,(t-last)*p.length);excess(previous[i][0]+span*.02-point[0]);excess(Math.abs(point[1]-previous[i][1])-span*3);excess(Math.abs(point[2]-previous[i][2])-span*3);}
      // Amostras intermediárias detectam alças que dobram o perfil sobre o centro.
      if(i<5)for(const u of [.25,.5,.75]){const q=surfaceProfilePoint(p,s,i,corners[i],corners[i+1],u);excess(-q[2]);excess(p.floor-80-q[1]);}
    }
    previous=points;last=t;
  }
  const ids:ProfilePointId[]=['roof-edge','shoulder','widest','rocker','underbody'];
  for(const end of ['front','rear'] as const){
    const s=sampleSection(p,end==='front'?0:1),corners=sectionPoints(p,s),sign=end==='front'?-1:1;
    if(p.endSilhouette?.[end]){
      const stations=new Set([...Array.from({length:33},(_,i)=>i/32),...p.endSilhouette[end]!.knots.map(k=>k.u)]);
      let previous=Infinity;
      for(const t of [...stations].sort((a,b)=>a-b)){const q=endSilhouettePoint(p,end,t);excess(q[1]-previous-1);excess(p.floor-80-q[1]);excess((q[0]-(s.t-.5)*p.length)*sign-600);excess(-10-(q[0]-(s.t-.5)*p.length)*sign);previous=q[1];}
    }
    const previousWidth:number[]=[],samples=new Set(Array.from({length:33},(_,i)=>i/32));
    for(const curve of Object.values(p.endBezier?.[end]??{}))curve?.knots.forEach((k,i)=>{samples.add(k.u);if(i)samples.add((curve.knots[i-1].u+k.u)/2);});
    let sample=0;
    for(const u of [...samples].sort((a,b)=>a-b)){
      let height=Infinity;
      for(let j=0;j<ids.length;j++){
        const index=j+1,a=index<5?surfaceProfilePoint(p,s,index,corners[index],corners[index+1],0):corners[index];
        const q=endLinePoint(p,end,ids[j],a,[a[0],a[1],-a[2]],u);
        if(sample>0)excess(q[2]-previousWidth[j]);previousWidth[j]=q[2];
        excess((q[0]-a[0])*sign-600);excess(-10-(q[0]-a[0])*sign);
        // As faixas da tampa não podem inverter sua ordem vertical.
        // O ombro elevado na lateral continua permitido; a proteção é só do fechamento.
        if(j>0)excess((j>=3?20:8)-height+q[1]);excess(p.floor-80-q[1]);height=q[1];
      }
      sample++;
    }
  }
  return penalty;
}
export function constrainEdit(before:Project,edit:(fraction:number)=>Project,extra:(p:Project)=>number=()=>0):ConstrainedEdit {
  const budget=shapePenalty(before)+extra(before)+1e-6;
  const acceptable=(p:Project)=>{try{parseProject(p);return shapePenalty(p)+extra(p)<=budget;}catch{return false;}};
  const full=edit(1);if(acceptable(full))return {project:full,limited:false};
  let lo=0,hi=1,best=before;
  for(let i=0;i<9;i++){const mid=(lo+hi)/2,candidate=edit(mid);if(acceptable(candidate)){lo=mid;best=candidate;}else hi=mid;}
  return {project:best,limited:true};
}
