import {baseControl,physicalControl,parseBezier} from './bezier.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
import {fairSlope} from './fair-interpolation.ts';
import {canvasPaths} from './canvas-edit.ts';
import type {CanvasTool,CanvasPath} from './canvas-edit.ts';
import {parseProject,profilePointIds,serializeProject} from './project.ts';
import type {Project} from './project.ts';
import {regularizeWindowPillar} from './window-fairing.ts';
import {windowOutlines} from './side-windows.ts';
import {shapePenalty} from './edit-constraints.ts';
import {buildMesh,validateMesh,wheelArchIssues} from './geometry.ts';
import {withGeometryCache} from './geometry-cache.ts';
const round=(v:number)=>Math.round(v*1e7)/1e7;
export function fairCurve(curve:BezierCurve,path?:CanvasPath):BezierCurve{
  const result=structuredClone(curve),stations=curve.knots.map(k=>k.u),physical=curve.basis==='physical'&&path?.basePoint;
  const axes:[number,number]=path?.end?[0,1]:[1,2],gain:Vec2=path?.end?[path.end==='front'?-1:1,1]:[1,path?.gain(.5)[1]===0?0:1];
  const points=curve.knots.map((k,i)=>physical?physicalControl(curve,i,'value',path!.basePoint!,axes,gain):[k.value[0],k.value[1],k.axial?.value??0]);
  const derivatives=points.map((_,i)=>[0,1,2].map(j=>fairSlope(stations,points.map(q=>q[j]),i)));
  result.knots.forEach((k,i)=>{
    for(const field of ['incoming','outgoing'] as const){
      const neighbor=i+(field==='incoming'?-1:1);if(neighbor<0||neighbor>=points.length)continue;
      const u=k.u+(stations[neighbor]-k.u)/3,world=points[i].map((v,j)=>v+derivatives[i][j]*(u-k.u));
      if(physical){
        const base=baseControl(path!.basePoint!,k.u,u),axial=[0,1,2].find(j=>!axes.includes(j))!;
        k[field]=[(world[axes[0]]-base[axes[0]])/gain[0],gain[1]?(world[axes[1]]-base[axes[1]])/gain[1]:0].map(round) as Vec2;
        k.axial??={value:0,incoming:0,outgoing:0};k.axial[field]=round(world[axial]-base[axial]);
      }else{k[field]=[round(world[0]),round(world[1])];if(k.axial)k.axial[field]=round(world[2]);}
      k[field==='incoming'?'incomingU':'outgoingU']=u;
    }
  });
  try{return parseBezier(result);}catch{return curve;}
}
function draftRefinement(source:Project):Project{
  let p:Project={...source,refinement:{version:1},endFlow:{front:source.endFlow?.front??1,rear:source.endFlow?.rear??1}};
  const map=(values:Record<string,BezierCurve|undefined>|undefined)=>values?Object.fromEntries(Object.entries(values).map(([id,c])=>[id,c?fairCurve(c):c])):undefined;
  p={...p,...(p.layout.volumeBezier?{layout:{...p.layout,volumeBezier:map(p.layout.volumeBezier)}}:{}),...(p.transitionBezier?{transitionBezier:map(p.transitionBezier)}:{}),characterLines:p.characterLines.map(l=>l.bezier?{...l,bezier:fairCurve(l.bezier)}:l),...(p.endSilhouette?{endSilhouette:map(p.endSilhouette)}:{})};
  const tool:CanvasTool={layer:'meso',kind:'design',volume:'front',parameter:'roof',line:'roof-center',section:p.sections[0].id,character:''};
  for(const line of profilePointIds){
    const paths=canvasPaths(p,{...tool,line}),curve=p.designBezier?.[line];
    if(curve)p={...p,designBezier:{...p.designBezier,[line]:fairCurve(curve,paths[0])}};
    for(const end of ['front','rear'] as const){const c=p.endBezier?.[end]?.[line],path=paths.find(path=>path.end===end&&!path.meridian);if(c&&path)p={...p,endBezier:{...p.endBezier,[end]:{...p.endBezier?.[end],[line]:fairCurve(c,path)}}};}
  }
  p={...p,sections:p.sections.map(s=>{
    if(!s.profileBezier)return s;
    const paths=canvasPaths(p,{...tool,kind:'profile',section:s.id});
    return {...s,profileBezier:s.profileBezier.map((curve,i)=>fairCurve(curve,paths[i]))};
  })};
  if(p.sideWindows){
    const originalWindows=p.sideWindows;
    for(const width of [originalWindows.trimWidth,originalWindows.trimWidth*.75,originalWindows.trimWidth*.5,3]){
      const windows={...originalWindows,trimWidth:Math.max(3,width)};
      try{windowOutlines(p,windows);p={...p,sideWindows:windows};break;}catch{ /* Mantém largura uniforme que caiba nos cantos refinados. */ }
    }
  }
  return regularizeWindowPillar(p);
}
function blendDraft(source:Project,target:Project,amount:number):Project{
  if(amount===1)return target;
  // Retém posições e parâmetros de autoria; reduz apenas a mudança das alças.
  const blend=(a:unknown,b:unknown,key=''):unknown=>{
    if(typeof a==='number'&&typeof b==='number')return key==='value'||key==='u'?a:a+(b-a)*amount;
    if(Array.isArray(b))return b.map((v,i)=>blend(Array.isArray(a)?a[i]:undefined,v,key));
    if(b&&typeof b==='object')return Object.fromEntries(Object.entries(b).map(([k,v])=>[k,blend(a&&typeof a==='object'?(a as Record<string,unknown>)[k]:undefined,v,k)]));
    return b;
  };
  return blend(source,target) as Project;
}
export function refineBody(source:Project){
  return withGeometryCache(()=>{
    const draft=draftRefinement(source),budget=shapePenalty(source)+1e-4;
    for(const amount of [1,.75,.5,.25]){
      try{
        const project=parseProject(blendDraft(source,draft,amount));if(shapePenalty(project)>budget)continue;
        const mesh=buildMesh(project,12),issues=[...wheelArchIssues(project),...validateMesh(mesh)];if(issues.length)continue;
        return {project,mesh,changed:serializeProject(project)!==serializeProject(source),amount};
      }catch{ /* Tenta uma correção mais conservadora. */ }
    }
    throw new Error('O refinamento não encontrou uma correção segura para esta forma. O estudo foi preservado.');
  });
}
