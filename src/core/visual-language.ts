import type {Project,ProfilePointId,SurfaceTreatment} from './project.ts';
export type StyleRegion='front'|'cabin'|'rear';
export type StylePreset='blocky'|'soft-blocky'|'technical'|'organic'|'sculptural';
export interface StyleSettings {planarity:number;convexity:number;concavity:number;tension:number;crease:number;transitionWidth:number;cornerRadius:number;continuity:'position'|'tangent'|'curvature'}
export interface ResolvedStyle extends StyleSettings {continuityLevel:number;influence:number}
const level=(c:StyleSettings['continuity'])=>c==='position'?0:c==='tangent'?1:2;
const resolved=(s:StyleSettings):ResolvedStyle=>({...s,continuityLevel:level(s.continuity),influence:1});
export type StylePatch=Partial<StyleSettings>;
export interface VisualLanguage {global:StyleSettings|null;regions:Partial<Record<StyleRegion,StylePatch>>;lines:Partial<Record<ProfilePointId,StylePatch>>;junctions:Partial<Record<'front'|'rear',Partial<Record<ProfilePointId,StylePatch>>>>}
export type StyleTarget={kind:'global'}|{kind:'region';region:StyleRegion}|{kind:'line';line:ProfilePointId}|{kind:'junction';end:'front'|'rear';line:ProfilePointId}|{kind:'cut';id:string};
export const stylePresets:Record<StylePreset,{label:string;settings:StyleSettings}>={
 blocky:{label:'Geométrica / blocky',settings:{planarity:.9,convexity:.18,concavity:0,tension:.8,crease:.95,transitionWidth:35,cornerRadius:3,continuity:'position'}},
 'soft-blocky':{label:'Geométrica arredondada',settings:{planarity:.8,convexity:.2,concavity:.05,tension:.6,crease:.5,transitionWidth:70,cornerRadius:18,continuity:'tangent'}},
 technical:{label:'Tensa / técnica',settings:{planarity:.5,convexity:.3,concavity:.15,tension:.85,crease:.65,transitionWidth:65,cornerRadius:12,continuity:'curvature'}},
 organic:{label:'Orgânica / fluida',settings:{planarity:.08,convexity:.7,concavity:.1,tension:.3,crease:.05,transitionWidth:160,cornerRadius:45,continuity:'curvature'}},
 sculptural:{label:'Escultural',settings:{planarity:.15,convexity:.65,concavity:.65,tension:.6,crease:.25,transitionWidth:120,cornerRadius:30,continuity:'curvature'}},
};
const lines:ProfilePointId[]=['roof-center','roof-edge','shoulder','widest','rocker','underbody'];
const regions:StyleRegion[]=['front','cabin','rear'];
export function parseStylePatch(input:unknown,complete=false):StylePatch{
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Parâmetros da linguagem visual inválidos.');
 const v=input as Record<string,unknown>,result:Record<string,unknown>={};
 for(const key of ['planarity','convexity','concavity','tension','crease','transitionWidth','cornerRadius'] as const){const value=v[key];if(value===undefined&&!complete)continue;const max=key==='transitionWidth'?400:key==='cornerRadius'?1000:1,min=key==='transitionWidth'?20:0;if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new Error('Parâmetro da linguagem visual fora do limite.');result[key]=value;}
 if(v.continuity!==undefined||complete){if(!['position','tangent','curvature'].includes(v.continuity as string))throw new Error('Continuidade da linguagem visual inválida.');result.continuity=v.continuity;}
 return result as StylePatch;
}
export function parseVisualLanguage(input:unknown):VisualLanguage{
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Linguagem visual inválida.');const v=input as Record<string,unknown>;
 const map=(value:unknown,keys:string[])=>{if(value===undefined)return {};if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw new Error('Escopo da linguagem visual inválido.');return Object.fromEntries(Object.entries(value).map(([k,p])=>[k,parseStylePatch(p)]));};
 const ends=v.junctions;if(ends!==undefined&&(!ends||typeof ends!=='object'||Array.isArray(ends)||Object.keys(ends).some(k=>!['front','rear'].includes(k))))throw new Error('Junções da linguagem visual inválidas.');
 return {global:v.global===null?null:parseStylePatch(v.global,true) as StyleSettings,regions:map(v.regions,regions),lines:map(v.lines,lines),junctions:Object.fromEntries(Object.entries(ends??{}).map(([end,p])=>[end,map(p,lines)]))};
}
export function styleRegion(p:Project,t:number):StyleRegion{return t<p.layout.cabinStart?'front':t>p.layout.cabinEnd?'rear':'cabin';}
function legacyTreatment(t:SurfaceTreatment|undefined):StylePatch{return t?{continuity:t.kind==='marked'?'position':t.kind==='rounded'?'tangent':'curvature',crease:t.kind==='marked'?1:t.kind==='rounded'?.4:.05,transitionWidth:t.width}:{};}
export function resolveStyle(p:Project,line:ProfilePointId,t:number,end?:'front'|'rear'):ResolvedStyle|undefined{
 const style=p.visualLanguage;if(!style)return undefined;
 const local=style.lines[line],regional=style.regions[styleRegion(p,t)],junction=end?style.junctions[end]?.[line]:undefined;
 // Transição gradual nas fronteiras de região, com ajustes locais aplicados depois.
 const blend=(a:ResolvedStyle,b:ResolvedStyle,u:number):ResolvedStyle=>Object.fromEntries(Object.keys(a).map(k=>[k,typeof a[k as keyof StyleSettings]==='number'?(a[k as keyof StyleSettings] as number)+((b[k as keyof StyleSettings] as number)-(a[k as keyof StyleSettings] as number))*u:u<.5?a[k as keyof StyleSettings]:b[k as keyof StyleSettings]])) as unknown as ResolvedStyle;
 const base=style.global??stylePresets['soft-blocky'].settings,active=(patch:StylePatch|undefined)=>!!patch&&Object.keys(patch).length>0;
 let value={...resolved({...base,...regional}),influence:style.global||active(regional)?1:0};
 for(const [boundary,left,right] of [[p.layout.cabinStart,'front','cabin'],[p.layout.cabinEnd,'cabin','rear']] as const){if(Math.abs(t-boundary)<.04){const q=Math.max(0,Math.min(1,(t-boundary+.04)/.08)),w=q*q*(3-2*q);value=blend({...resolved({...base,...style.regions[left]}),influence:style.global||active(style.regions[left])?1:0},{...resolved({...base,...style.regions[right]}),influence:style.global||active(style.regions[right])?1:0},w);}}
 if(!style.global&&!value.influence&&!active(local)&&!active(junction))return undefined;
 const patch={...legacyTreatment(p.surfaceTreatments?.[line]),...local,...junction};return {...value,...patch,influence:active(local)||active(junction)?1:value.influence,continuityLevel:patch.continuity?level(patch.continuity):value.continuityLevel};
}
export function styleForTarget(p:Project,target:StyleTarget):StyleSettings{
 const base=p.visualLanguage?.global??stylePresets['soft-blocky'].settings;
 if(target.kind==='global')return base;
 if(target.kind==='region')return {...base,...p.visualLanguage?.regions[target.region]};
 if(target.kind==='cut')return {...base,cornerRadius:p.surfaceLoops?.find(l=>l.id===target.id)?.cornerRadii?.[0]??base.cornerRadius};
 const t=target.kind==='junction'?(target.end==='front'?0:1):.5;return resolveStyle(p,target.line,t,target.kind==='junction'?target.end:undefined)??{...base,...legacyTreatment(p.surfaceTreatments?.[target.line])};
}
export function changeStyle(p:Project,targets:StyleTarget[],patch:StylePatch|null):Project{
 if(!targets.length)throw new Error('Selecione um escopo para a linguagem visual.');if(patch)patch=parseStylePatch(patch);
 let result=structuredClone(p);const style=result.visualLanguage??{global:null,regions:{},lines:{},junctions:{}};let body=false;
 for(const target of targets){
  if(target.kind==='cut'){const loop=result.surfaceLoops?.find(l=>l.id===target.id);if(!loop)throw new Error('Recorte selecionado não existe.');if(patch?.cornerRadius!==undefined)loop.cornerRadii=loop.contour.knots.slice(0,-1).map(()=>patch.cornerRadius!);else if(patch===null)loop.cornerRadii=defaultCutRadii(result,{...loop,cornerRadii:undefined});continue;}
  body=true;if(target.kind==='global'){style.global=patch===null?null:{...(style.global??stylePresets['soft-blocky'].settings),...patch};continue;}
  const container=target.kind==='region'?style.regions:target.kind==='line'?style.lines:(style.junctions[target.end]??={}),key=target.kind==='region'?target.region:target.line;
  const record=container as Record<string,StylePatch>;if(patch===null)delete record[key];else record[key]={...record[key],...patch};
  if(target.kind==='line'&&result.surfaceTreatments){delete result.surfaceTreatments[target.line];if(!Object.keys(result.surfaceTreatments).length)delete result.surfaceTreatments;}
 }
 if(body)result.visualLanguage=!style.global&&!Object.keys(style.regions).length&&!Object.keys(style.lines).length&&!Object.values(style.junctions).some(j=>Object.keys(j??{}).length)?undefined:parseVisualLanguage(style);return result;
}

const boundarySamples=new WeakSet<Project>();
export function markBoundarySample(p:Project):Project{boundarySamples.add(p);return p;}
export function isBoundarySample(p:Project):boolean{return boundarySamples.has(p);}

export function hasStyledEnd(p:Project):boolean{return ['front','rear'].some(end=>lines.some(line=>!!resolveStyle(p,line,end==='front'?0:1,end as 'front'|'rear')));}

// Somente na criação: raios locais já autorados nunca são substituídos.
export function defaultCutRadii(p:Project,loop:import('./surface-loops.ts').SurfaceLoop):number[]{
 return loop.contour.knots.slice(0,-1).map((k,i)=>resolveStyle(p,lines[Math.min(lines.length-1,Math.round(Math.abs(k.value[1])))],k.value[0])?.cornerRadius??loop.cornerRadii?.[i]??(loop.kind==='window'?18:12));
}
