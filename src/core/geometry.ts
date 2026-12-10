import {buildModularMesh} from './modular-mesh.ts';
import {resolveStyle,isBoundarySample,hasStyledEnd} from './visual-language.ts';
import {weldStoredVertices} from './mesh-weld.ts';
import {fairInterpolate,fairProfileBlend} from './fair-interpolation.ts';
import {applySideWindows} from './side-windows.ts';
import {buildFenderParts} from './fender-mesh.ts';
import {appendEndCap,endLinePoint,capSurfacePoint} from './end-caps.ts';
import {wheelDesignOffset,wheelPanelWeight} from './wheel-design.ts';
import {refineWheelMesh} from './wheel-refinement.ts';
import {withGeometryCache,cachedGeometry,cachedSectionGeometry} from './geometry-cache.ts';
import { blendBezier, evaluateBezier, evaluatePhysical,controlU } from './bezier.ts';
import { parseProject } from './project.ts';
import type { Project, Section } from './project.ts';
import { buildArchedMesh, wheelArchIssues as checkArches } from './wheel-arches.ts';
import {applySurfaceLoops,regularizeSurfaceTopology} from './surface-cuts.ts';

export interface MeshData { faceModules?:string[]; positions: Float32Array; indices: Uint32Array; uv: Float32Array; ringSize: number; rings: number; regions?: Uint8Array; bodyNormals?: Float32Array; glassPlanes?:{polygon:[number,number][];normal:[number,number,number]}[]; parts?:{id:string;name:string;mesh:MeshData}[] }
type Point = [number, number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Hermite monotônica por parâmetro: não cria alturas/larguras fora dos controles.
function interpolate(sections: Section[], index: number, t: number, key: 'width' | 'roof' | 'shoulder' | 'roofRatio',refined=false): number {
  if(refined)return fairInterpolate(sections.map(s=>s.t),sections.map(s=>s[key]),index,t);
  const a = sections[index], b = sections[index + 1], span = b.t - a.t;
  const slope = (i: number) => (sections[i + 1][key] - sections[i][key]) / (sections[i + 1].t - sections[i].t);
  const tangent = (i: number) => {
    if (i === 0) return slope(0);
    if (i === sections.length - 1) return slope(i - 1);
    const left = slope(i - 1), right = slope(i);
    return left * right <= 0 ? 0 : 2 * left * right / (left + right);
  };
  return (2*t**3-3*t*t+1)*a[key] + (t**3-2*t*t+t)*span*tangent(index)
    + (-2*t**3+3*t*t)*b[key] + (t**3-t*t)*span*tangent(index+1);
}
function interpolateControls(a:Section,b:Section,t:number,sections?:Section[],index=0) {
  return a.profileControls.map(control=>{
    const next=b.profileControls.find(point=>point.id===control.id)!;
    if(sections){
      const at=(s:Section)=>s.profileControls.find(c=>c.id===control.id)!,stations=sections.map(s=>s.t),value=(key:'dy'|'dz'|'tension'|'roofInfluence'|'crown')=>fairInterpolate(stations,sections.map(s=>at(s)[key]??0),index,t);
      return {...control,dy:value('dy'),dz:value('dz'),tension:value('tension'),roofInfluence:value('roofInfluence'),crown:value('crown'),crease:t===0?control.crease:t===1?next.crease:control.crease&&next.crease,curvature:fairInterpolate(stations,sections.map(s=>curvature(at(s))),index,t)};
    }
    return {...control,dy:lerp(control.dy,next.dy,t),dz:lerp(control.dz,next.dz,t),tension:lerp(control.tension,next.tension,t),
      // Curvatura é somente uma amostra derivada; não pertence ao arquivo de autoria.
      crease:control.crease&&next.crease,roofInfluence:lerp(control.roofInfluence??0,next.roofInfluence??0,t),crown:lerp(control.crown??0,next.crown??0,t),curvature:lerp(curvature(control),curvature(next),t)};
  });
}
function curvature(control:{crease:boolean;tension:number;curvature?:number}) {
  return control.curvature??(control.crease?0:.35+control.tension*.65);
}

function legacySectionPoints(p: Project, s: Section): Point[] {
  const weights=macroWeights(p,s.t), volumes=p.layout.volumes;
  const scale=(key:'width'|'height')=>weights.front*volumes.front[key]+weights.cabin*volumes.cabin[key]+weights.rear*volumes.rear[key];
  const boundaries={front:[0,p.layout.cabinStart],cabin:[p.layout.cabinStart,p.layout.cabinEnd],rear:[p.layout.cabinEnd,1]};
  let macroY=0,macroW=0;
  for(const key of ['front','cabin','rear'] as const){
    const [start,end]=boundaries[key],u=Math.max(0,Math.min(1,(s.t-start)/(end-start)));
    const offset=evaluateBezier(p.layout.volumeBezier?.[key],u);macroY+=offset[0]*weights[key];macroW+=offset[1]*weights[key];
  }
  const delta=(key:'roof'|'width'|'shoulder')=>evaluateBezier(p.transitionBezier?.[key],s.t)[0];
  const w = Math.max(100,(s.width+delta('width'))*scale('width')+macroW) / 2, f = p.floor, x = (s.t - .5) * p.length;
  const roof=f+(s.roof-f)*scale('height')+macroY+delta('roof'), shoulder=f+(s.shoulder-f)*scale('height')+macroY*.55+delta('shoulder');
  const control=(id:string)=>s.profileControls?.find(c=>c.id===id)??{dy:0,dz:0,tension:0,crease:true};
  const center=s.profileControls.find(c=>c.id==='roof-center');
  const sharedRoof=(center?.dy??0)*(center?.roofInfluence??0);
  const half: Point[] = [
    [x, roof+control('roof-center').dy+(center?.crown??0), 0], [x, roof - 25+control('roof-edge').dy+sharedRoof, w*s.roofRatio+control('roof-edge').dz],
    [x, shoulder+control('shoulder').dy, w*.94+control('shoulder').dz], [x, lerp(f, shoulder, .72)+control('widest').dy, w+control('widest').dz],
    [x, f+55+control('rocker').dy, w*.94+control('rocker').dz], [x, f+control('underbody').dy, w*.65+control('underbody').dz], [x, f, 0],
  ];
  const ids=['roof-center','roof-edge','shoulder','widest','rocker','underbody'] as const;
  for(let i=0;i<ids.length;i++){const offset=evaluateBezier(p.designBezier?.[ids[i]],s.t);half[i][1]+=offset[0];if(i>0)half[i][2]+=offset[1];}
  const roofOffset=evaluateBezier(p.designBezier?.['roof-center'],s.t)[0];half[1][1]+=roofOffset*(center?.roofInfluence??0);
  return [...half, ...half.slice(1, -1).reverse().map(([x,y,z]): Point => [x,y,-z])];
}

function macroWeights(p:Project,t:number) {
  const start=p.layout.cabinStart,end=p.layout.cabinEnd,blend=.06;
  const smooth=(a:number,b:number,v:number)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u);};
  const cabin=smooth(start-blend,start+blend,t)*(1-smooth(end-blend,end+blend,t));
  return {front:1-smooth(start-blend,start+blend,t),cabin,rear:smooth(end-blend,end+blend,t)};
}

function profileTension(s:Section,index:number) {
  const ids: (string|null)[]=['roof-center','roof-edge','shoulder','widest','rocker','underbody',null,'underbody','rocker','widest','shoulder','roof-edge'];
  const a=ids[index%ids.length]?s.profileControls?.find(c=>c.id===ids[index%ids.length]):undefined;
  const next=ids[(index+1)%ids.length]?s.profileControls?.find(c=>c.id===ids[(index+1)%ids.length]):undefined;
  const strength=((a?curvature(a):0)+(next?curvature(next):0))/2;
  return index>=6?-strength:strength;
}
function profilePoint(a:Point,b:Point,u:number,tension:number):Point {
  const dx=b[2]-a[2],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1,bulge=tension*Math.min(120,length*.3);
  const cx=(a[2]+b[2])/2-dy/length*bulge,cy=(a[1]+b[1])/2+dx/length*bulge,v=1-u;
  return [a[0]+(b[0]-a[0])*u,v*v*a[1]+2*v*u*cy+u*u*b[1],v*v*a[2]+2*v*u*cx+u*u*b[2]];
}
function treatedProfilePoint(p:Project,s:Section,index:number,a:Point,b:Point,u:number):Point {
 const ids=['roof-center','roof-edge','shoulder','widest','rocker','underbody',null,'underbody','rocker','widest','shoulder','roof-edge'] as const;
 const start=ids[index],end=ids[(index+1)%12],firstStyle=start?resolveStyle(p,start,s.t):undefined,lastStyle=end?resolveStyle(p,end,s.t):undefined;
 const original=profilePoint(a,b,u,profileTension(s,index)),corners=legacySectionPoints(p,s),direction=b.map((v,j)=>v-a[j]) as Point;
 const first=firstStyle?undefined:start?p.surfaceTreatments?.[start]:undefined,last=lastStyle?undefined:end?p.surfaceTreatments?.[end]:undefined;
 if(!first&&!last&&!firstStyle&&!lastStyle)return original;
 const tangent=(node:number,treatment:typeof first,style:typeof firstStyle,atStart:boolean):Point=>{
  if(!style&&treatment?.kind==='marked')return [...direction];
  if(!style&&!treatment){const e=1e-5,lo=atStart?0:1-e,hi=atStart?e:1,q0=profilePoint(a,b,lo,profileTension(s,index)),q1=profilePoint(a,b,hi,profileTension(s,index));return q1.map((v,j)=>(v-q0[j])/e) as Point;}
  const before=corners[(node+11)%12],center=corners[node],after=corners[(node+1)%12],vector=after.map((v,j)=>v-before[j]),length=Math.hypot(...vector)||1,span=Math.min(Math.hypot(...center.map((v,j)=>v-before[j])),Math.hypot(...after.map((v,j)=>v-center[j])));
  const magnitude=style?Math.min(span*.9,style.transitionWidth*(1.2+style.tension)*(1.6-style.crease*.6)*(1+style.convexity*.2)):Math.min(span*.8,treatment!.width*(treatment!.kind==='integrated'?3:2)),weight=style?Math.min(1,style.continuityLevel):1;
  return vector.map((v,j)=>direction[j]*(1-weight)+v/length*magnitude*weight) as Point;
 };
 const ta=tangent(index,first,firstStyle,true),tb=tangent((index+1)%12,last,lastStyle,false),t=u,t2=t*t,t3=t2*t,t4=t3*t,t5=t4*t;
 if(!firstStyle&&!lastStyle&&first?.kind!=='integrated'&&last?.kind!=='integrated')return a.map((v,j)=>(2*t3-3*t2+1)*v+(t3-2*t2+t)*ta[j]+(-2*t3+3*t2)*b[j]+(t3-t2)*tb[j]) as Point;
 const ca=firstStyle?Math.max(0,firstStyle.continuityLevel-1):first?.kind==='integrated'?1:0,cb=lastStyle?Math.max(0,lastStyle.continuityLevel-1):last?.kind==='integrated'?1:0;
 const sa=direction.map((v,j)=>(6*v-4*ta[j]-2*tb[j])*(1-ca)),sb=direction.map((v,j)=>(-6*v+2*ta[j]+4*tb[j])*(1-cb));
 const point=a.map((v,j)=>(1-10*t3+15*t4-6*t5)*v+(t-6*t3+8*t4-3*t5)*ta[j]+(.5*t2-1.5*t3+1.5*t4-.5*t5)*sa[j]+(10*t3-15*t4+6*t5)*b[j]+(-4*t3+7*t4-3*t5)*tb[j]+(.5*t3-t4+.5*t5)*sb[j]) as Point;
 if(!firstStyle&&!lastStyle)return point;
 const A=firstStyle??lastStyle!,B=lastStyle??A,planarity=A.planarity+(B.planarity-A.planarity)*u,span=Math.hypot(...direction),width=A.transitionWidth+(B.transitionWidth-A.transitionWidth)*u,fraction=Math.max(.04,Math.min(.4,width/(span||1))),q=Math.max(0,Math.min(1,Math.min(u,1-u)/fraction)),weight=q*q*q*(10+q*(-15+6*q));
 const convexity=A.convexity+(B.convexity-A.convexity)*u,concavity=A.concavity+(B.concavity-A.concavity)*u,fullness=(convexity*(index===3?.25:1)-concavity*(index===3?1:.2))*(1-planarity),bulge=Math.min(20,span*.03)*fullness*64*t3*(1-u)**3,norm=Math.hypot(direction[1],direction[2])||1;
 const progress=u*u*u*(10+u*(-15+6*u)),influence=(firstStyle?.influence??0)*(1-progress)+(lastStyle?.influence??0)*progress;return point.map((v,j)=>{const styled=v+((a[j]+direction[j]*u)-v)*planarity*weight+(j===1?direction[2]/norm:j===2?-direction[1]/norm:0)*bulge;return original[j]+(styled-original[j])*influence;}) as Point;
}
export function interpolateProfileSegment(s:Section,index:number,a:Point,b:Point,u:number,p?:Project):Point {
  const result=p?treatedProfilePoint(p,s,index,a,b,u):profilePoint(a,b,u,profileTension(s,index));
  const segment=index<5?index:index>=7?11-index:-1;
  if(segment>=0){const offset=evaluateBezier(s.profileBezier?.[segment],index>=7?1-u:u);result[1]+=offset[0];result[2]+=(index>=7?-1:1)*offset[1];}
  return result;
}
// A borda superior de cada extremidade é o próprio arco da Greenhouse.
// O centro da silhueta encontra esse arco, sem uma faixa de tampa entre os dois.
function legacySurfaceProfilePoint(p:Project,s:Section,index:number,a:Point,b:Point,u:number):Point {
  const result=interpolateProfileSegment(s,index,a,b,u,p);
  if(!(p.endCaps||p.endBezier||p.endSilhouette||hasStyledEnd(p)&&!isBoundarySample(p))||index!==0&&index!==11)return result;
  for(const end of ['front','rear'] as const){
    if(!p.endCaps&&!p.endBezier&&!p.endSilhouette&&!resolveStyle(p,'roof-edge',end==='front'?0:1,end))continue;
    const distance=end==='front'?s.t:1-s.t,q=Math.max(0,1-distance/.12),weight=q*q*q*(10+q*(-15+6*q));
    if(!weight)continue;
    const edge=sampleSection(p,end==='front'?0:1),corners=legacySectionPoints(p,edge);
    const greenhouse=interpolateProfileSegment(edge,1,corners[1],corners[2],0,p);
    const target=endLinePoint(p,end,'roof-edge',greenhouse,[greenhouse[0],greenhouse[1],-greenhouse[2]],index===0?(1-u)/2:1-u/2);
    const source=interpolateProfileSegment(edge,index,corners[index],corners[(index+1)%corners.length],u,p);
    for(let axis=0;axis<3;axis++)result[axis]+=(target[axis]-source[axis])*weight;
  }
  return result;
}
export function designCurveBase(p:Project,t:number,index:number):Point {
  const s=sampleSection(p,t),corners=legacySectionPoints(p,s);
  const point=index<5?legacySurfaceProfilePoint(p,s,index,corners[index],corners[index+1],0):[...corners[index]] as Point;
  const ids=['roof-center','roof-edge','shoulder','widest','rocker','underbody'] as const,offset=evaluateBezier(p.designBezier?.[ids[index]],t);
  point[1]-=offset[0];if(index>0)point[2]-=offset[1];
  if(index===1){
    const delta=designDelta(p,t,0),gain=s.profileControls.find(c=>c.id==='roof-center')?.roofInfluence??0;
    point[0]+=delta[0]*gain;point[1]+=delta[1]*gain;
  }
  return point;
}
function designDelta(p:Project,t:number,index:number):Point {
  return cachedGeometry(p,`delta:${t}:${index}`,()=>computeDesignDelta(p,t,index));
}
function computeDesignDelta(p:Project,t:number,index:number):Point {
  const ids=['roof-center','roof-edge','shoulder','widest','rocker','underbody'] as const,curve=p.designBezier?.[ids[index]];
  if(curve?.basis!=='physical')return [0,0,0];
  const base=(u:number)=>designCurveBase(p,u,index),final=evaluatePhysical(curve,t,base,[1,2],[1,index===0?0:1]),raw=base(t),offset=evaluateBezier(curve,t);
  return [final[0]-raw[0],final[1]-raw[1]-offset[0],index===0?0:final[2]-raw[2]-offset[1]].map(v=>Math.abs(v)<1e-8?0:v) as Point;
}
function designedProfileBase(p:Project,s:Section,index:number,a:Point,b:Point,u:number):Point {
  return legacySurfaceProfilePoint(p,s,index,a,b,u);
}
export function sectionPoints(p:Project,s:Section):Point[]{
  return cachedSectionGeometry(p,'section-points',s,()=>computeSectionPoints(p,s));
}
function computeSectionPoints(p:Project,s:Section):Point[]{
  const points=legacySectionPoints(p,s);
  // A silhueta governa também a borda do teto, inclusive a componente física
  // das alças. Aplicar apenas o deslocamento legado deixava uma crista central.
  const roofDelta=designDelta(p,s.t,0),gain=s.profileControls.find(c=>c.id==='roof-center')?.roofInfluence??0;
  points[1][0]+=roofDelta[0]*gain;points[1][1]+=roofDelta[1]*gain;
  for(let i=0;i<6;i++){
    const delta=designDelta(p,s.t,i);
    for(let j=0;j<3;j++)points[i][j]+=delta[j];
    if(i>0){const mirror=points.length-i;points[mirror]=[points[i][0],points[i][1],-points[i][2]];}
  }
  return points;
}
export function profileCurveBase(p:Project,s:Section,index:number,a:Point,b:Point,u:number):Point {
  const point=designedProfileBase(p,s,index,a,b,u),segment=index<5?index:index>=7?11-index:-1;
  if(segment>=0){const value=evaluateBezier(s.profileBezier?.[segment],index>=7?1-u:u);point[1]-=value[0];point[2]-=(index>=7?-1:1)*value[1];}
  return point;
}
export function surfaceProfilePoint(p:Project,s:Section,index:number,a:Point,b:Point,u:number):Point {
  if(index>=6){const q=surfaceProfilePoint(p,s,11-index,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]],1-u);return [q[0],q[1],Math.abs(q[2])<1e-7?0:-q[2]];}
  const result=rawSurfaceProfilePoint(p,s,index,a,b,u);
  if((index===0||index===5)&&(p.endCaps||p.endBezier||p.endSilhouette||hasStyledEnd(p)&&!isBoundarySample(p)))for(const end of ['front','rear'] as const){
    if(!p.endCaps&&!p.endBezier&&!p.endSilhouette&&!resolveStyle(p,'roof-edge',end==='front'?0:1,end))continue;
    const distance=end==='front'?s.t:1-s.t,q=Math.max(0,1-distance/.12),weight=q*q*q*(10+q*(-15+6*q));
    if(!weight)continue;
    const edge=sampleSection(p,end==='front'?0:1),corners=sectionPoints(p,edge);
    const upper=index===0;
    const seam=rawSurfaceProfilePoint(p,edge,upper?1:4,corners[upper?1:4],corners[upper?2:5],upper?0:1);
    const line=upper?'roof-edge':'underbody';
    const target=endLinePoint(p,end,line,seam,[seam[0],seam[1],-seam[2]],upper?(1-u)/2:u/2);
    const source=rawSurfaceProfilePoint(p,edge,index,corners[index],corners[index+1],u);
    for(let axis=0;axis<3;axis++)result[axis]+=(target[axis]-source[axis])*weight;
  }
  return result;
}
function rawSurfaceProfilePoint(p:Project,s:Section,index:number,a:Point,b:Point,u:number):Point {
  if(index===5)return a.map((v,j)=>v+(b[j]-v)*u) as Point;
  const segment=index<5?index:index>=7?11-index:-1,curve=segment>=0?s.profileBezier?.[segment]:undefined;
  const pair=segment>=0&&segment<=2?cachedGeometry(p,`profile-pair:${s.t}:${segment}`,()=>{
    const i=Math.min(p.sections.length-2,Math.max(0,p.sections.findIndex((q,i)=>i<p.sections.length-1&&s.t>=q.t&&s.t<=p.sections[i+1].t)));
    const left=p.sections[i].profileBezier?.[segment],right=p.sections[i+1].profileBezier?.[segment];
    const physical=left?.basis==='physical'||right?.basis==='physical';
    const compatible=left&&right&&left.basis===right.basis&&left.knots.length===right.knots.length&&left.knots.every((k,j)=>k.u===right.knots[j].u&&controlU(left,j,'incoming')===controlU(right,j,'incoming')&&controlU(left,j,'outgoing')===controlU(right,j,'outgoing'));
    const mixedFamily=!!p.refinement&&cachedGeometry(p,`mixed-profile:${segment}`,()=>{
      const curves=p.sections.map(q=>q.profileBezier?.[segment]),template=curves.find(c=>c?.basis==='physical');
      return !!template&&curves.some(c=>!c||c.basis!==template.basis||c.knots.length!==template.knots.length||c.knots.some((k,j)=>k.u!==template.knots[j].u||controlU(c,j,'incoming')!==controlU(template,j,'incoming')||controlU(c,j,'outgoing')!==controlU(template,j,'outgoing')));
    });
    if(!mixedFamily&&(!physical||compatible))return undefined;
    const t=Math.max(0,Math.min(1,(s.t-p.sections[i].t)/(p.sections[i+1].t-p.sections[i].t)));
    return {left,right,t:p.refinement&&segment===0?t*t*t*(10+t*(-15+6*t)):t};
  }):undefined;
  if(pair){
    // Controles de deslocamento e controles físicos possuem bases distintas.
    // Misturar suas posições evita mudar a interpretação da seção ao cruzá-la.
    const reverse=index>=7,parameter=reverse?1-u:u,base=(t:number)=>profileCurveBase(p,s,index,a,b,reverse?1-t:t);
    const at=(c:typeof curve)=>c?evaluatePhysical(c,parameter,base,[1,2],[1,reverse?-1:1]):base(parameter);
    const left=at(pair.left),right=at(pair.right);
    return left.map((v,j)=>v+(right[j]-v)*pair.t) as Point;
  }
  if(curve?.basis==='physical'){
    const reverse=index>=7,base=(t:number)=>profileCurveBase(p,s,index,a,b,reverse?1-t:t);
    return evaluatePhysical(curve,reverse?1-u:u,base,[1,2],[1,reverse?-1:1]);
  }
  return designedProfileBase(p,s,index,a,b,u);
}
export function windowSurfacePoint(p:Project,q:[number,number],side=1):Point{
  const w=p.sideWindows!,start=w.followCabin?p.layout.cabinStart:w.start,end=w.followCabin?p.layout.cabinEnd:w.end,t=start+(end-start)*q[0],s=sampleSection(p,t),corners=sectionPoints(p,s),index=w.band==='greenhouse'?1:2;
  const point=deformBodyPoint(p,surfaceProfilePoint(p,s,index,corners[index],corners[index+1],q[1]));return [point[0],point[1],point[2]*side];
}
export function endSilhouettePoint(p:Project,end:'front'|'rear',t:number,includeOffsets=true):Point{
  return cachedGeometry(p,`end-silhouette:${end}:${t}:${includeOffsets}`,()=>{
    const s=sampleSection(p,end==='front'?0:1),corners=sectionPoints(p,s),row=12+48*t,index=Math.min(4,Math.floor(row/12)),u=(row-index*12)/12;
    const a=surfaceProfilePoint(p,s,index,corners[index],corners[index+1],u),b:Point=[a[0],a[1],-a[2]];
    const anchor=(i:number):Point=>i<5?rawSurfaceProfilePoint(p,s,i,corners[i],corners[i+1],0):corners[5];
    return capSurfacePoint(p,end,row,.5,a,b,anchor,includeOffsets);
  });
}
export function wheelSurfacePoint(p:Project,s:Section,index:number,u:number):Point{
  return cachedSectionGeometry(p,`wheel-surface:${index}:${u}`,s,()=>{
    const corners=sectionPoints(p,s);
    return surfaceProfilePoint(p,s,index,corners[index],corners[index+1],u);
  }).slice() as Point;
}
export function surfaceAtHeight(p:Project,s:Section,height:number):{segment:number;u:number;point:Point}{
  return cachedSectionGeometry(p,`height:${height}`,s,()=>{
    const corners=sectionPoints(p,s);
    // Começar pela lateral externa: um capô rebaixado pode cruzar a mesma
    // altura antes do volume sobre a roda. O recorte deve preservar esse volume.
    for(let segment=4;segment>=0;segment--){
      const at=(u:number)=>wheelSurfacePoint(p,s,segment,u);
      let previous=at(0);
      for(let step=1;step<=12;step++){
        const next=at(step/12);
        if(previous[1]>=height&&next[1]<=height){
          if(Math.abs(next[1]-height)<1e-8)return {segment,u:step/12,point:next};
          let lo=(step-1)/12,hi=step/12;
          for(let iteration=0;iteration<28;iteration++){const mid=(lo+hi)/2;if(at(mid)[1]>height)lo=mid;else hi=mid;}
          const u=(lo+hi)/2,point=at(u);point[1]=height;return {segment,u,point};
        }
        previous=next;
      }
    }
    return {segment:4,u:1,point:[...corners[5]] as Point};
  });
}
export function sectionProfile(p:Project,s:Section,subdivisions=6):Point[] {
  const corners=sectionPoints(p,s);
  return corners.flatMap((a,index)=>Array.from({length:subdivisions},(_,i)=>surfaceProfilePoint(p,s,index,a,corners[(index+1)%corners.length],i/subdivisions)));
}

export function sampleSection(p:Project,t:number): Section {
  return cachedGeometry(p,`sample:${t}`,()=>computeSampleSection(p,t));
}
function computeSampleSection(p:Project,t:number): Section {
  const index=Math.min(p.sections.length-2,Math.max(0,p.sections.findIndex((s,i)=>i<p.sections.length-1&&t>=s.t&&t<=p.sections[i+1].t)));
  const a=p.sections[index],b=p.sections[index+1],u=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)));
  const s:Section={...a,t,width:interpolate(p.sections,index,u,'width',!!p.refinement),roof:interpolate(p.sections,index,u,'roof',!!p.refinement),
    shoulder:interpolate(p.sections,index,u,'shoulder',!!p.refinement),roofRatio:interpolate(p.sections,index,u,'roofRatio',!!p.refinement),profileControls:interpolateControls(a,b,u,p.refinement?p.sections:undefined,index),profileBezier:Array.from({length:5},(_,i)=>p.refinement?fairProfileBlend(p.sections,index,u,i):blendBezier(a.profileBezier?.[i],b.profileBezier?.[i],u))};
  s.shoulder=Math.max(p.floor+60,Math.min(s.roof-40,s.shoulder));
  return s;
}

export function wheelArchIssues(p:Project): string[] { return checkArches(p,t=>sampleSection(p,t)); }

function buildBaseMesh(project: Project, subdivisions = 6,preciseNormals=true): MeshData {
  const p = parseProject(project);
  if (!Number.isInteger(subdivisions) || subdivisions < 1 || subdivisions > 32) throw new Error('Resolução inválida.');
  if(p.wheelArches.enabled&&!wheelArchIssues(p).length) return buildArchedMesh(p,subdivisions,t=>sampleSection(p,t),preciseNormals);
  const ringSize = 144, rings = (p.sections.length - 1)*subdivisions + 1;
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let r = 0; r < rings; r++) {
    const index = Math.min(Math.floor(r/subdivisions), p.sections.length-2);
    const t = (r-index*subdivisions)/subdivisions;
    const a = p.sections[index], b = p.sections[index+1];
    const s: Section = { ...a, t: lerp(a.t,b.t,t),
      width: interpolate(p.sections,index,t,'width',!!p.refinement), roof: interpolate(p.sections,index,t,'roof',!!p.refinement),
      shoulder: interpolate(p.sections,index,t,'shoulder',!!p.refinement), roofRatio: interpolate(p.sections,index,t,'roofRatio',!!p.refinement),profileControls:interpolateControls(a,b,t,p.refinement?p.sections:undefined,index),profileBezier:Array.from({length:5},(_,i)=>p.refinement?fairProfileBlend(p.sections,index,t,i):blendBezier(a.profileBezier?.[i],b.profileBezier?.[i],t)) };
    s.shoulder = Math.max(p.floor+60,Math.min(s.roof-40,s.shoulder));
    const corners = sectionPoints(p,s);
    for (let k = 0; k < ringSize; k++) {
      const i = Math.floor(k/12), u = (k%12)/12, a = corners[i], b = corners[(i+1)%12];
      const point=surfaceProfilePoint(p,s,i,a,b,u);
      positions.push(point[0]/1000,point[1]/1000,point[2]/1000);
      uv.push(s.t,k/ringSize);
      if (r < rings-1) {
        const v = r*ringSize+k, next = r*ringSize+(k+1)%ringSize;
        indices.push(v,next,v+ringSize, next,next+ringSize,v+ringSize);
      }
    }
  }
  if(p.endCaps||p.endBezier||p.endSilhouette||hasStyledEnd(p)){
    const weld=new Map<string,number>();
    const key=(point:Point)=>point.map(v=>(v/1000).toFixed(8)).join(':');
    for(let id=0;id<positions.length/3;id++)weld.set(key([positions[id*3]*1000,positions[id*3+1]*1000,positions[id*3+2]*1000]),id);
    const vertex=(point:Point,u:number,v:number)=>{const k=key(point),existing=weld.get(k);if(existing!==undefined)return existing;const id=positions.length/3;positions.push(...point.map(n=>n/1000));uv.push(u,v);weld.set(k,id);return id;};
    const triangle=(a:number,b:number,c:number)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,b,c);};
    for(const end of [0,rings-1])appendEndCap(p,end===0?'front':'rear',Array.from({length:ringSize},(_,k)=>end*ringSize+k),positions,vertex,triangle);
  }else for (const end of [0, rings-1]) {
    const s = end === 0 ? p.sections[0] : p.sections.at(-1)!;
    const center = positions.length/3;
    positions.push((s.t-.5)*p.length/1000,(s.roof+p.floor)/2000,0);
    uv.push(s.t,.5);
    for (let k = 0; k < ringSize; k++) {
      const a = end*ringSize+k, b = end*ringSize+(k+1)%ringSize;
      indices.push(...(end === 0 ? [center,b,a] : [center,a,b]));
    }
  }
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices), uv: new Float32Array(uv), ringSize, rings };
}

export function validateMesh(m: MeshData): string[] {
  const errors:string[]=[],edges=new Map<number|string,number>(),count=m.positions.length/3,p=m.positions;
  if(m.positions.some(v=>!Number.isFinite(v))||m.uv.some(v=>!Number.isFinite(v)))errors.push('Coordenadas não finitas.');
  if(m.uv.length!==count*2)errors.push('Quantidade de UVs inválida.');
  if(m.regions&&m.regions.length!==m.indices.length/3)errors.push('Quantidade de regiões inválida.');
  if(m.regions&&m.regions.some(region=>region>4))errors.push('Região de material desconhecida.');
  for(let i=0;i<m.indices.length;i+=3){
    const a=m.indices[i],b=m.indices[i+1],c=m.indices[i+2];
    if(a>=count||b>=count||c>=count){errors.push('Índice fora da malha.');break;}
    const bx=p[b*3]-p[a*3],by=p[b*3+1]-p[a*3+1],bz=p[b*3+2]-p[a*3+2],cx=p[c*3]-p[a*3],cy=p[c*3+1]-p[a*3+1],cz=p[c*3+2]-p[a*3+2];
    if(Math.hypot(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx)<1e-10){errors.push('Face degenerada.');break;}
    for(let e=0;e<3;e++){
      const x=e===0?a:e===1?b:c,y=e===0?b:e===1?c:a,lo=Math.min(x,y),hi=Math.max(x,y),key=count<94906265?lo*count+hi:`${lo}:${hi}`;
      edges.set(key,(edges.get(key)??0)+1);
    }
  }
  if ([...edges.values()].some(count=>count!==2)) errors.push('Malha com borda aberta ou aresta não manifold.');
  for(const part of m.parts??[])for(const issue of validateMesh(part.mesh))errors.push(`${part.name}: ${issue}`);
  return errors;
}

export function characterHeight(line:Project['characterLines'][number],t:number,project?:Project,visited=new Set<string>()):number {
  const points=line.points;
  const found=points.findIndex((_,i)=>i<points.length-1&&t<=points[i+1].t);
  const i=found<0?points.length-2:found;
  const slope=(j:number)=>(points[j+1].height-points[j].height)/(points[j+1].t-points[j].t);
  const tangent=(j:number)=>{
    if(j===0)return slope(0);
    if(j===points.length-1)return slope(j-1);
    const left=slope(j-1),right=slope(j);
    if(left*right<=0)return 0;
    const before=points[j].t-points[j-1].t,after=points[j+1].t-points[j].t;
    const w1=2*after+before,w2=after+2*before;
    return (w1+w2)/(w1/left+w2/right);
  };
  const a=points[i],b=points[i+1],span=b.t-a.t,u=Math.max(0,Math.min(1,(t-a.t)/span));
  const raw=(2*u**3-3*u*u+1)*a.height+(u**3-2*u*u+u)*span*tangent(i)
    +(-2*u**3+3*u*u)*b.height+(u**3-u*u)*span*tangent(i+1)+evaluateBezier(line.bezier,t)[0];
  const f=line.flow,source=project?.characterLines.find(l=>l.id===f?.source);
  if(!f||!source||visited.has(line.id)||t<f.start||t>f.end)return raw;
  const seen=new Set(visited);seen.add(line.id);
  const progress=Math.max(0,Math.min(1,(t-f.start)/(f.end-f.start))),smooth=progress*progress*(3-2*progress),distance=f.offset*(f.mode==='parallel'?1:f.mode==='converge'?1-smooth:smooth),edge=Math.min(.05,(f.end-f.start)/4);
  const weight=f.strength*(f.start===0?1:smoothFade((t-f.start)/edge))*(f.end===1?1:smoothFade((f.end-t)/edge));
  const target=characterHeight(source,t,project,seen)+distance+evaluateBezier(line.bezier,t)[0];
  return raw+(target-raw)*weight;
}
const smoothFade=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*u*(10+u*(-15+6*u));};
export function characterOffset(project:Project,point:Point):number {
  const [x,y,z]=point,t=x/project.length+.5;
  let offset=0;
  for(const line of project.characterLines){
    if(!line.enabled||t<line.points[0].t||t>line.points.at(-1)!.t)continue;
    const distance=Math.abs(y-characterHeight(line,t,project))/line.influence;
    if(distance>=1)continue;
    // Sem cúspide na crista; valor e derivadas se anulam no limite da influência.
    const profile=(1-distance*distance)**3;
    const fade=smoothFade((t-line.points[0].t)/.04)*smoothFade((line.points.at(-1)!.t-t)/.04);
    offset+=line.depth*Math.pow(profile,1+line.continuity)*fade;
  }
  if(offset===0)return 0;
  return Math.sign(z)*offset*smoothFade(Math.abs(z)/80)*wheelPanelWeight(project,point);
}
export function deformBodyPoint(project:Project,point:Point):Point {
  const [x,y,z]=point;
  return [x,y,z+characterOffset(project,point)+(Math.abs(z)<80?0:Math.sign(z)*wheelDesignOffset(project,point))];
}
const separateBodyCache=new Map<string,{signature:string;mesh:MeshData}>();
let interactiveBase:{signature:string;mesh:MeshData}|undefined;
export function bodyShapeKey(project:Project):string{
  return JSON.stringify({...parseProject(project),name:undefined,wheelArches:{...project.wheelArches,
    axles:Object.fromEntries(Object.entries(project.wheelArches.axles??{}).map(([id,d])=>[id,d?.fender.construction==='separate'?{...d,lip:undefined,fender:{construction:'separate'}}:d]))}});
}
function copyBody(mesh:MeshData):MeshData{
  return {...mesh,positions:mesh.positions.slice(),indices:mesh.indices.slice(),uv:mesh.uv.slice(),
    ...(mesh.regions?{regions:mesh.regions.slice()}:{}),...(mesh.bodyNormals?{bodyNormals:mesh.bodyNormals.slice()}:{})};
}
export function buildMesh(project:Project,subdivisions=project.refinement?12:6,interactive=false):MeshData {
  return withGeometryCache(()=>{
    if(project.modularBody)return buildModularMesh(project.modularBody,project.modularBody.assembly&&interactive?4:subdivisions);
    const cacheable=!project.surfaceLoops?.some(l=>l.enabled)&&Object.values(project.wheelArches.axles??{}).some(d=>d?.fender.construction==='separate');
    const slot=`${subdivisions}:${interactive}`;
    // Os controles de uma peça separada não modificam o body. O cache possui
    // cópia própria: transferir buffers ao renderer não pode invalidá-lo.
    const signature=cacheable?bodyShapeKey(project):'';
    const previous=cacheable?separateBodyCache.get(slot):undefined;
    let mesh:MeshData;
    if(previous?.signature===signature)mesh=copyBody(previous.mesh);
    else{
      mesh=applySurfaceLoops(weldStoredVertices(applySideWindows(project.visualLanguage?regularizeSurfaceTopology(computeMesh(project,subdivisions,interactive)):computeMesh(project,subdivisions,interactive),project)),project);
      if(cacheable){
        separateBodyCache.set(slot,{signature,mesh:copyBody(mesh)});
        if(separateBodyCache.size>3)separateBodyCache.delete(separateBodyCache.keys().next().value!);
      }
    }
    const parts=[...(mesh.parts??[]),...buildFenderParts(project,mesh)];return parts.length?{...mesh,parts}:mesh;
  });
}
function computeMesh(project:Project,subdivisions:number,interactive=false):MeshData {
  let mesh:MeshData;
  if(interactive){
    const signature=JSON.stringify({subdivisions,...project,name:undefined,sideWindows:undefined,characterLines:undefined,
      wheelArches:{...project.wheelArches,axles:Object.fromEntries(Object.entries(project.wheelArches.axles??{}).map(([id,d])=>[id,d?{...d,
        fender:{enabled:d.fender.enabled,construction:d.fender.construction,width:d.fender.width,influence:d.fender.influence},
        lip:{width:d.lip.width,projection:!!d.lip.projection}}:d]))}});
    if(interactiveBase?.signature===signature)mesh=copyBody(interactiveBase.mesh);
    else{mesh=buildBaseMesh(project,subdivisions,false);interactiveBase={signature,mesh:copyBody(mesh)};}
  }else mesh=buildBaseMesh(project,subdivisions);
  const passes=interactive?0:3;
  for(let pass=0;pass<passes;pass++){
    const refined=refineWheelMesh(mesh,project);if(refined===mesh)break;mesh=refined;
  }
  if(project.characterLines.some(line=>line.enabled&&line.depth!==0)){
    for(let pass=0;pass<passes;pass++)mesh=refineWheelMesh(mesh,project,point=>characterOffset(project,point));
  }
  if(!project.characterLines?.some(l=>l.enabled)&&!project.wheelArches.axles)return weldStoredVertices(mesh);
  for(let i=0;i<mesh.positions.length;i+=3){
    const point=deformBodyPoint(project,[mesh.positions[i]*1000,mesh.positions[i+1]*1000,mesh.positions[i+2]*1000]);
    mesh.positions[i+2]=point[2]/1000;
  }
  return weldStoredVertices(mesh);
}
