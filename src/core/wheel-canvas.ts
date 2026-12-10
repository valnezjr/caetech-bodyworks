import {emptyCurve,evaluateBezier,refineBezier} from './bezier.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
import {buildMesh,sampleSection,surfaceAtHeight,deformBodyPoint} from './geometry.ts';
import type {MeshData} from './geometry.ts';
import {fenderSurface} from './fender-mesh.ts';
import {defaultFenderContour,defaultFenderProfile,normalizeFenderContour,normalizeFenderProfile} from './fender-curves.ts';
import {archCenter,cutoutHeight,wheelDesign,withWheelDesign} from './wheel-design.ts';
import type {Axle,WheelDesign} from './wheel-design.ts';
import type {Project} from './project.ts';
import type {CanvasPath,Point3} from './canvas-edit.ts';
export type WheelCurveMode='opening'|'contour'|'section';
export interface WheelCanvasControl {mode:WheelCurveMode;map:(u:number,value:Vec2)=>Point3;shift:(u:number,value:Vec2,delta:Point3)=>{u:number;value:Vec2}}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function openingCurve(d:WheelDesign):BezierCurve{
  if(d.cutoutBezier)return d.cutoutBezier;
  if(d.shape==='circular'||d.shape==='elliptical'){
    const angles=[0,Math.PI/4,Math.PI/2,3*Math.PI/4,Math.PI],c=emptyCurve(angles.map(a=>(1-Math.cos(a))/2)),scale=4/3*Math.tan(Math.PI/16);
    c.knots.forEach((k,i)=>{
      const a=angles[i],y=i===0||i===4?0:100*Math.sin(a),dx=.5*Math.sin(a)*scale,dy=100*Math.cos(a)*scale;
      k.value=[y,0];k.incoming=[clamp(y-dy,0,100),0];k.outgoing=[clamp(y+dy,0,100),0];
      if(i)k.incomingU=clamp(k.u-dx,c.knots[i-1].u,k.u);
      if(i<4)k.outgoingU=clamp(k.u+dx,k.u,c.knots[i+1].u);
    });
    return refineBezier(c);
  }
  const c=emptyCurve(d.points.map(q=>q.u));
  c.knots.forEach((k,i)=>{
    k.value=[100*cutoutHeight(d,k.u)/d.height,0];
    const lo=Math.max(0,k.u-1e-6),hi=Math.min(1,k.u+1e-6),slope=100*(cutoutHeight(d,hi)-cutoutHeight(d,lo))/(hi-lo)/d.height;
    k.incoming=[clamp(k.value[0]-slope*(k.u-(c.knots[i-1]?.u??k.u))/3,0,150),0];
    k.outgoing=[clamp(k.value[0]+slope*((c.knots[i+1]?.u??k.u)-k.u)/3,0,150),0];
  });return c;
}
export function normalizeOpeningCurve(curve:BezierCurve){
  const c=structuredClone(curve);
  for(const k of c.knots)for(const f of ['value','incoming','outgoing'] as const)k[f]=[clamp(k[f][0],0,150),0];
  c.knots[0].value=[0,0];c.knots.at(-1)!.value=[0,0];return c;
}
// Inversão local da mesma superfície usada pela peça; não usa um diagrama aproximado.
function inverse(map:WheelCanvasControl['map'],mode:WheelCurveMode,u:number,value:Vec2,delta:Point3){
  const origin=map(u,value),target=origin.map((v,i)=>v+delta[i]),initial=[u,...value],q=[...initial];
  for(let iteration=0;iteration<4;iteration++){
    const at=map(q[0],[q[1],q[2]]),axes=mode==='contour'?[1,2]:[0,1],derivatives=axes.map(axis=>{
      const h=axis===0?.0001:.01,next=[...q];next[axis]+=h;const b=map(next[0],[next[1],next[2]]);return b.map((v,i)=>(v-at[i])/h);
    }),[a,b]=derivatives,d=target.map((v,i)=>v-at[i]),dot=(a:number[],b:number[])=>a.reduce((s,v,i)=>s+(mode!=='section'&&i===2?0:v*b[i]),0),aa=dot(a,a),bb=dot(b,b),ab=dot(a,b),ad=dot(a,d),bd=dot(b,d),den=aa*bb-ab*ab;
    if(Math.abs(den)>1e-9){q[axes[0]]+=(ad*bb-bd*ab)/den;q[axes[1]]+=(bd*aa-ad*ab)/den;}
    else if(aa>bb&&aa>1e-9)q[axes[0]]+=ad/aa;else if(bb>1e-9)q[axes[1]]+=bd/bb;else break;
    q[0]=clamp(q[0],0,1);q[1]=clamp(q[1],mode==='contour'?-120:0,mode==='contour'?120:mode==='opening'?150:135);q[2]=mode==='contour'?clamp(q[2],-120,120):0;
  }
  return {u:q[0],value:[q[1],q[2]] as Vec2};
}
// Projetos são snapshots imutáveis; o WeakMap não retém estudos descartados.
const pathCache=new WeakMap<Project,{body:MeshData|undefined;paths:Map<string,CanvasPath[]>}>();
export function wheelCanvasPaths(p:Project,axle:Axle,mode:WheelCurveMode,section:number,side:1|-1,body?:MeshData):CanvasPath[]{
  if(mode==='opening')body=undefined; // A abertura independe da malha assíncrona.
  let entry=pathCache.get(p);
  if(!entry||entry.body!==body){entry={body,paths:new Map()};pathCache.set(p,entry);}
  const key=`${axle}:${mode}:${section}:${side}`,known=entry.paths.get(key);if(known)return known;
  const paths=buildWheelCanvasPaths(p,axle,mode,section,side,body);entry.paths.set(key,paths);return paths;
}
function buildWheelCanvasPaths(p:Project,axle:Axle,mode:WheelCurveMode,section:number,side:1|-1,body?:MeshData):CanvasPath[]{
  if(!p.wheelArches.enabled)return [];
  const d=wheelDesign(p,axle);if(!d.enabled)return [];
  let curve:BezierCurve,map:WheelCanvasControl['map'];
  if(mode==='opening'){
    curve=openingCurve(d);const center=archCenter(p,axle);
    map=(u,value)=>{const x=center+(u-.5)*d.width,y=d.centerHeight+value[0]*d.height/100,s=sampleSection(p,x/p.length+.5),q=deformBodyPoint(p,surfaceAtHeight(p,s,y).point);return [x,y,side*Math.abs(q[2])];};
  }else{
    if(!d.fender.enabled||d.fender.construction!=='separate')return [];
    const mesh=body??buildMesh({...p,sideWindows:undefined,wheelArches:{...p.wheelArches,axles:Object.fromEntries(Object.entries(p.wheelArches.axles??{}).map(([key,value])=>[key,value?{...value,fender:{...value.fender,enabled:false}}:value]))}});
    const surface=fenderSurface(p,mesh,axle,side),local=d.fender.sections[Math.min(section,d.fender.sections.length-1)];
    if(mode==='contour'){curve=d.fender.contourBezier??defaultFenderContour();map=(u,value)=>surface.sample(surface.arcRow(u),1,undefined,value);}
    else{curve=local.profileBezier??d.fender.profileBezier??defaultFenderProfile(d.fender);map=(v,value)=>surface.sample(surface.arcRow(local.u),v,value[0]/100);}
  }
  const label=mode==='opening'?'Abertura da roda':mode==='contour'?'Contorno externo do fender':`Perfil do fender · seção ${section+1}`;
  return [{id:`wheel-${axle}-${mode}-${section}-${side}`,label,curve,point:u=>map(u,evaluateBezier(curve,u)),gain:()=>[1,1],range:[0,1],axis:0,profile:false,joinedEndpoints:true,wheel:{mode,map,shift:(u,value,delta)=>inverse(map,mode,u,value,delta)}}];
}
export function putWheelCurve(p:Project,axle:Axle,mode:WheelCurveMode,section:number,curve:BezierCurve){
  const d=structuredClone(wheelDesign(p,axle));
  if(mode==='opening'){d.cutoutBezier=normalizeOpeningCurve(curve);d.shape='custom';}
  else if(mode==='contour')d.fender.contourBezier=normalizeFenderContour(curve);
  else{const i=Math.min(section,d.fender.sections.length-1);d.fender.sections[i].profileBezier=normalizeFenderProfile(curve,d.fender.preserveRim!==false);}
  return withWheelDesign(p,axle,d);
}
