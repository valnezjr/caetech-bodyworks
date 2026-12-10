import type {Project,ProfilePointId} from './project.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
import type {CanvasPath,CanvasTool} from './canvas-edit.ts';
import type {StyleTarget} from './visual-language.ts';
import {resolveStyle} from './visual-language.ts';
import {canvasPaths,guidePoint} from './canvas-edit.ts';
import {controlU} from './bezier.ts';
import {fairSlope} from './fair-interpolation.ts';
import {fairCurve} from './refine-body.ts';
import {parseProject,serializeProject,profilePointIds} from './project.ts';
import {sampleSection,sectionPoints,surfaceProfilePoint,buildMesh,validateMesh,wheelArchIssues} from './geometry.ts';
import {endLinePoint} from './end-caps.ts';
import {shapePenalty} from './edit-constraints.ts';
import {withGeometryCache} from './geometry-cache.ts';
export interface RefineLocks {lines:ProfilePointId[];points:Record<string,number[]>}
export interface ScopedFairOptions {targets:StyleTarget[];strength:number;maxDisplacement:number;movePoints:boolean;protectCreases:boolean;pathId?:string;pointUs?:number[]}
export function parseRefineLocks(value:unknown):RefineLocks{
 if(!value||typeof value!=='object')throw new Error('Proteções de refino inválidas.');const v=value as RefineLocks;
 if(!Array.isArray(v.lines)||v.lines.some(l=>!profilePointIds.includes(l))||!v.points||typeof v.points!=='object'||Array.isArray(v.points)||Object.keys(v.points).length>200)throw new Error('Proteções de refino inválidas.');
 for(const [id,us]of Object.entries(v.points))if(!/^[a-zA-Z0-9_-]{1,120}$/.test(id)||!Array.isArray(us)||us.length>41||us.some(u=>typeof u!=='number'||!Number.isFinite(u)||u<0||u>1))throw new Error('Ponto protegido inválido.');
 return {lines:[...new Set(v.lines)],points:Object.fromEntries(Object.entries(v.points).map(([id,us])=>[id,[...new Set(us)].sort((a,b)=>a-b)]))};
}
function accepted(p:Project,target:StyleTarget,line:ProfilePointId,path:CanvasPath,u:number){
 if(target.kind==='global')return true;
 if(target.kind==='line')return target.line===line;
 if(target.kind==='junction')return target.line===line&&(path.end===target.end||!path.end&&(target.end==='front'?u===0:u===1));
 if(target.kind==='region'){const ranges={front:[0,p.layout.cabinStart],cabin:[p.layout.cabinStart,p.layout.cabinEnd],rear:[p.layout.cabinEnd,1]},[a,b]=ranges[target.region];return path.end?target.region===path.end:u>=a-1e-8&&u<=b+1e-8;}
 return false;
}
function fairPath(path:CanvasPath):BezierCurve{
 const source=path.curve;if(source.basis==='physical')return fairCurve(source,path);
 const curve=structuredClone(source),stations=curve.knots.map(k=>k.u),world=stations.map(u=>path.point(u)),axes:[number,number]=path.end?[0,1]:[1,2],gain:Vec2=path.end?[path.end==='front'?-1:1,1]:[1,path.gain(.5)[1]===0?0:1];
 curve.knots.forEach((k,i)=>{const e=1e-5,lo=Math.max(0,k.u-e),hi=Math.min(1,k.u+e),baseA=path.basePoint?.(lo),baseB=path.basePoint?.(hi);
  for(const field of ['incoming','outgoing']as const){const neighbor=i+(field==='incoming'?-1:1);if(neighbor<0||neighbor>=stations.length)continue;const du=(stations[neighbor]-k.u)/3;k[field]=axes.map((axis,j)=>gain[j]?k.value[j]+(fairSlope(stations,world.map(q=>q[axis]),i)-(baseA&&baseB?(baseB[axis]-baseA[axis])/(hi-lo):0))*du/gain[j]:k.value[j]) as Vec2;if(source.knots[i][field==='incoming'?'incomingU':'outgoingU']!==undefined)k[field==='incoming'?'incomingU':'outgoingU']=k.u+du;}
 });return curve;
}
function sampleShape(p:Project,stations:number[]){
 const points:number[][]=[];
 for(const t of stations){const s=sampleSection(p,t),corners=sectionPoints(p,s);for(let i=0;i<5;i++)for(const u of [0,.25,.5,.75])points.push(surfaceProfilePoint(p,s,i,corners[i],corners[i+1],u));}
 for(const end of ['front','rear']as const)for(const line of profilePointIds.slice(1)){const i=profilePointIds.indexOf(line),a=guidePoint(p,end==='front'?0:1,i),b:[number,number,number]=[a[0],a[1],-a[2]];for(const u of [0,.005,.01,.02,.04,.06,.08,.1,.125,.2,.25,.375,.5,.625,.75,.8,.875,.9,.92,.94,.96,.98,.99,.995,1])points.push(endLinePoint(p,end,line,a,b,u));}
 return points;
}
export function scopedFairProject(source:Project,options:ScopedFairOptions){
 if(!Number.isFinite(options.strength)||options.strength<0||options.strength>1||!Number.isFinite(options.maxDisplacement)||options.maxDisplacement<0||options.maxDisplacement>200||!options.targets.length)throw new Error('Limites do refino inválidos.');
 return withGeometryCache(()=>{
  if(!options.strength||!options.maxDisplacement)return {project:source,mesh:buildMesh(source),changed:false,amount:0,maxDisplacement:0};
  const tool:CanvasTool={layer:'meso',kind:'design',volume:'front',parameter:'roof',line:'roof-center',section:source.sections[0].id,character:''};
  const changes:{tool:CanvasTool;paths:CanvasPath[];curves:BezierCurve[];section?:string}[]=[],protectedLines=new Set(source.refineLocks?.lines??[]);
  for(const line of profilePointIds){
   if(protectedLines.has(line))continue;
   const currentTool={...tool,line},paths=canvasPaths(source,currentTool).filter(path=>!path.mirrored),curves=paths.map(path=>{
    const original=path.curve,target=fairPath(path),locked=source.refineLocks?.points[path.id]??[];
    target.knots.forEach((k,i)=>{const old=original.knots[i],chosen=options.targets.some(t=>accepted(source,t,line,path,k.u))&&(!options.pathId||path.id===options.pathId)&&(!options.pointUs||options.pointUs.some(u=>Math.abs(u-k.u)<1e-8));const style=resolveStyle(source,line,path.end==='front'?0:path.end==='rear'?1:k.u,path.end),crease=options.protectCreases&&(style?style.crease>=.85:source.surfaceTreatments?.[line]?.kind==='marked');if(!chosen||crease||locked.some(u=>Math.abs(u-k.u)<1e-8)){target.knots[i]=structuredClone(old);return;}
     if(options.movePoints&&i>0&&i<target.knots.length-1){const a=path.point(original.knots[i-1].u),b=path.point(original.knots[i+1].u),point=path.point(k.u),left=k.u-original.knots[i-1].u,right=original.knots[i+1].u-k.u,delta=point.map((v,j)=>(a[j]*right+b[j]*left)/(left+right)-v),length=Math.hypot(...delta)||1,factor=Math.min(1,options.maxDisplacement/length),axes=path.end?[0,1]:[1,2],gain=path.end?[path.end==='front'?-1:1,1]:[1,path.gain(k.u)[1]===0?0:1];for(const field of ['value','incoming','outgoing']as const)k[field]=k[field].map((v,j)=>v+(gain[j]?delta[axes[j]]*factor/gain[j]:0)) as Vec2;}
    });return target;
   });changes.push({tool:currentTool,paths,curves});
  }
  for(const section of source.sections){
   if(!section.profileBezier)continue;const profileTool={...tool,kind:'profile'as const,section:section.id},paths=canvasPaths(source,profileTool).map(path=>({...path,id:`${section.id}-${path.id}`})),curves=paths.map((path,band)=>{
    if(!section.profileBezier?.[band]||protectedLines.has(profilePointIds[band])||protectedLines.has(profilePointIds[band+1])||options.protectCreases&&[profilePointIds[band],profilePointIds[band+1]].some(line=>(resolveStyle(source,line,section.t)?.crease??(source.surfaceTreatments?.[line]?.kind==='marked'?1:0))>=.85))return path.curve;
    const selected=options.targets.some(target=>target.kind==='global'||target.kind==='region'&&(target.region==='front'?section.t<=source.layout.cabinStart:target.region==='rear'?section.t>=source.layout.cabinEnd:section.t>=source.layout.cabinStart&&section.t<=source.layout.cabinEnd)||target.kind==='line'&&(target.line===profilePointIds[band]||target.line===profilePointIds[band+1])||target.kind==='junction'&&(target.end==='front'?section.t===0:section.t===1)&&(target.line===profilePointIds[band]||target.line===profilePointIds[band+1]));
    if(!selected||options.pathId&&options.pathId!==path.id)return path.curve;
    const target=fairPath(path),locked=source.refineLocks?.points[path.id]??[];
    target.knots.forEach((k,i)=>{const old=path.curve.knots[i];if(locked.some(u=>Math.abs(u-k.u)<1e-8)||options.pointUs&&!options.pointUs.some(u=>Math.abs(u-k.u)<1e-8)){target.knots[i]=structuredClone(old);return;}
     if(i===0||i===target.knots.length-1){k.incoming=[...k.value];k.outgoing=[...k.value];if(k.axial)k.axial.incoming=k.axial.outgoing=k.axial.value;}
     else if(options.movePoints){const a=path.point(path.curve.knots[i-1].u),b=path.point(path.curve.knots[i+1].u),point=path.point(k.u),delta=[(a[1]+b[1])/2-point[1],(a[2]+b[2])/2-point[2]],scale=Math.min(1,options.maxDisplacement/(Math.hypot(...delta)||1));for(const field of ['value','incoming','outgoing']as const)k[field]=k[field].map((v,j)=>v+delta[j]*scale)as Vec2;}
    });return target;
   });changes.push({tool:profileTool,paths,curves,section:section.id});
  }
  const stations=[...new Set([...Array.from({length:25},(_,i)=>i/24),0,.2,.4,.6,.8,1,...source.sections.map(s=>s.t),...Object.values(source.designBezier??{}).flatMap(c=>c?.knots.map(k=>k.u)??[])])].sort((a,b)=>a-b);
  const before=sampleShape(source,stations),budget=shapePenalty(source)+1e-4;
  const candidate=(amount:number)=>{
   let p=structuredClone(source);
   for(const change of changes)for(let pathIndex=0;pathIndex<change.paths.length;pathIndex++){
    const path=change.paths[pathIndex],original=path.curve,target=change.curves[pathIndex],curve=structuredClone(original);
    curve.knots.forEach((k,i)=>{for(const field of ['value','incoming','outgoing'] as const)k[field]=k[field].map((v,j)=>v+(target.knots[i][field][j]-v)*amount) as Vec2;
     for(const field of ['incoming','outgoing']as const){const key=field==='incoming'?'incomingU':'outgoingU',value=controlU(original,i,field)+(controlU(target,i,field)-controlU(original,i,field))*amount;if(k[key]!==undefined||Math.abs(value-controlU({...curve,knots:curve.knots.map((q,j)=>j===i?{...q,[key]:undefined}:q)},i,field))>1e-9)k[key]=value;}
     if(target.knots[i].axial){k.axial??={value:0,incoming:0,outgoing:0};for(const field of ['value','incoming','outgoing']as const)k.axial[field]+=(target.knots[i].axial![field]-k.axial[field])*amount;}
    });
    if(JSON.stringify(curve)===JSON.stringify(original))continue;
    if(change.section){const sectionId=change.section;p={...p,sections:p.sections.map(section=>{if(section.id!==sectionId)return section;const profiles=section.profileBezier?.slice()??[];profiles[pathIndex]=curve;return {...section,profileBezier:profiles};})};}
    else if(path.end&&path.meridian)p={...p,endSilhouette:{...p.endSilhouette,[path.end]:curve}};
    else if(path.end)p={...p,endBezier:{...p.endBezier,[path.end]:{...p.endBezier?.[path.end],[change.tool.line]:curve}}};
    else p={...p,designBezier:{...p.designBezier,[change.tool.line]:curve}};
   }
   return parseProject(p);
  };
  let amount=options.strength,maxDisplacement=0;
  for(let attempt=0;attempt<10;attempt++,amount*=.5){try{const project=candidate(amount),after=sampleShape(project,stations);maxDisplacement=Math.max(...before.map((q,i)=>Math.hypot(...q.map((v,j)=>v-after[i][j]))));if(maxDisplacement>options.maxDisplacement+1e-6||shapePenalty(project)>budget)continue;const mesh=buildMesh(project,12);if(validateMesh(mesh).length||wheelArchIssues(project).length)continue;return {project,mesh,changed:serializeProject(project)!==serializeProject(source),amount,maxDisplacement};}catch{/* Reduz a correção; o projeto original permanece intacto. */}}
  throw new Error('O refino não encontrou uma correção dentro do limite e com malha válida. A forma foi preservada.');
 });
}
