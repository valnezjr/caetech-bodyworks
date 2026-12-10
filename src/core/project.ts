import {parseModularBody} from './modular-body.ts';
import type {ModularBody} from './modular-body.ts';
import {parseRefineLocks} from './scoped-fairing.ts';
import type {RefineLocks} from './scoped-fairing.ts';
import {parseVisualLanguage} from './visual-language.ts';
import type {VisualLanguage} from './visual-language.ts';
import {validateSurfaceCuts} from './surface-cuts.ts';
import {parseSideWindows,windowOutlines} from './side-windows.ts';
import type {SideWindows} from './side-windows.ts';
import { blendBezier, parseBezier } from './bezier.ts';
import type { BezierCurve } from './bezier.ts';
import {parseWheelDesign} from './wheel-design.ts';
import type {WheelDesign} from './wheel-design.ts';
import {parseSurfaceLoops} from './surface-loops.ts';
import type {SurfaceLoop} from './surface-loops.ts';
export interface Section {
  id: string;
  name: string;
  t: number;
  width: number;
  roof: number;
  shoulder: number;
  roofRatio: number;
  profileControls: ProfileControl[];
  profileBezier?:BezierCurve[];
}

export type ProfilePointId = 'roof-center'|'roof-edge'|'shoulder'|'widest'|'rocker'|'underbody';
export interface ProfileControl { id: ProfilePointId; dy: number; dz: number; tension: number; crease: boolean; roofInfluence?:number; crown?:number }
export const profilePointIds: ProfilePointId[] = ['roof-center','roof-edge','shoulder','widest','rocker','underbody'];
export function defaultProfileControls(): ProfileControl[] {
  return profilePointIds.map(id=>({id,dy:0,dz:0,tension:0,crease:true,roofInfluence:1,crown:0}));
}
export interface DesignLayout {
  architecture: 'one-volume'|'two-volume'|'two-and-half-volume'|'three-volume';
  enginePosition: 'front'|'front-mid'|'rear-mid'|'rear';
  cabinStart: number;
  cabinEnd: number;
  volumeBezier?:Partial<Record<'front'|'cabin'|'rear',BezierCurve>>;
  volumes: { front: { width: number; height: number }; cabin: { width: number; height: number }; rear: { width: number; height: number } };
}
export function architecturePreset(project:Project,architecture:DesignLayout['architecture']):Project {
  const presets={
    'one-volume':{cabinStart:.23,cabinEnd:.84,widths:[1.02,.98,1.01],roof:[[0,.44],[.12,.58],[.32,.8],[.45,1],[.65,1],[.82,.91],[.94,.82],[1,.76]]},
    'two-volume':{cabinStart:.28,cabinEnd:.9,widths:[.98,1,1.02],roof:[[0,.34],[.12,.46],[.32,.66],[.45,.98],[.65,1],[.82,.86],[.94,.63],[1,.43]]},
    'two-and-half-volume':{cabinStart:.32,cabinEnd:.72,widths:[1,1,1],roof:[[0,.34],[.12,.45],[.32,.58],[.45,.98],[.65,1],[.82,.66],[.94,.49],[1,.41]]},
    'three-volume':{cabinStart:.32,cabinEnd:.68,widths:[1.01,.98,1.04],roof:[[0,.34],[.12,.44],[.32,.58],[.45,.98],[.65,1],[.82,.54],[.94,.42],[1,.39]]},
  }[architecture];
  const peak=Math.max(...project.sections.map(s=>s.roof))-project.floor;
  const roofAt=(t:number)=>{
    let i=presets.roof.findIndex(([end])=>t<=end);
    if(i<1)i=1;
    const [ta,fa]=presets.roof[i-1],[tb,fb]=presets.roof[i],u=Math.max(0,Math.min(1,(t-ta)/(tb-ta)));
    return project.floor+peak*(fa+(fb-fa)*u);
  };
  const volumes={
    front:{width:presets.widths[0],height:1},
    cabin:{width:presets.widths[1],height:1},
    rear:{width:presets.widths[2],height:1},
  };
  return {...project,layout:{...project.layout,architecture,cabinStart:presets.cabinStart,cabinEnd:presets.cabinEnd,volumes},
    sections:project.sections.map(section=>{
      const roof=Math.max(project.floor+150,Math.round(roofAt(section.t))),fraction=(section.shoulder-project.floor)/(section.roof-project.floor);
      const shoulder=Math.max(project.floor+60,Math.min(roof-40,Math.round(project.floor+(roof-project.floor)*fraction)));
      return {...section,roof,shoulder};
    })};
}

export interface CharacterLine {
  id:string; name:string; enabled:boolean; depth:number; influence:number; continuity:number;
  points:{t:number;height:number}[];
  bezier?:BezierCurve;
  flow?:{source:string;mode:'parallel'|'converge'|'diverge';strength:number;offset:number;start:number;end:number};
}
export interface SurfaceTreatment {kind:'marked'|'rounded'|'integrated';width:number}
export interface Project {
  modularBody?:ModularBody;
  visualLanguage?:VisualLanguage;
  refineLocks?:RefineLocks;
  surfaceLoops?:SurfaceLoop[];
  format: 'caetech-bodyworks';
  version: 3;
  units: 'mm';
  axes: 'X-longitudinal_Y-up_Z-lateral';
  name: string;
  length: number;
  wheelbase: number;
  frontOverhang?:number;
  floor: number;
  wheelArches: { enabled: boolean; radius: number; depth: number; axles?:Partial<Record<'front'|'rear',WheelDesign>> };
  layout: DesignLayout;
  sections: Section[];
  characterLines:CharacterLine[];
  sideWindows?:SideWindows;
  refinement?:{version:1};
  surfaceTreatments?:Partial<Record<ProfilePointId,SurfaceTreatment>>;
  transitionBezier?:Partial<Record<'roof'|'width'|'shoulder',BezierCurve>>;
  designBezier?:Partial<Record<ProfilePointId,BezierCurve>>;
  endCaps?:Record<'front'|'rear',Partial<Record<ProfilePointId,number>>>;
  endBezier?:Partial<Record<'front'|'rear',Partial<Record<ProfilePointId,BezierCurve>>>>;
  endSilhouette?:Partial<Record<'front'|'rear',BezierCurve>>;
  endFlow?:Partial<Record<'front'|'rear',number>>;
}

export function overhangs(p:Project):{front:number;rear:number} {
  const front=p.frontOverhang??(p.length-p.wheelbase)/2;
  return {front,rear:p.length-p.wheelbase-front};
}
export function axlePositions(p:Project):[number,number] {
  const front=-p.length/2+overhangs(p).front;
  return [front,front+p.wheelbase];
}
export function setOverhang(p:Project,end:'front'|'rear',value:number):Project {
  const spans={...overhangs(p),[end]:value};
  return parseProject({...p,length:p.wheelbase+spans.front+spans.rear,frontOverhang:spans.front});
}
export function resizeDimensions(p:Project,length:number,wheelbase:number):Project {
  const span=length-wheelbase;
  return parseProject({...p,length,wheelbase,...(p.frontOverhang!==undefined?{frontOverhang:Math.max(300,Math.min(span-300,span*overhangs(p).front/(p.length-p.wheelbase)))}:{})});
}

// Reposiciona os loops de cada massa ao mover suas fronteiras, preservando IDs e perfis.
export function moveCabinBoundary(project:Project,key:'cabinStart'|'cabinEnd',value:number):Project {
  const before=[0,project.layout.cabinStart,project.layout.cabinEnd,1];
  const layout={...project.layout,[key]:value},after=[0,layout.cabinStart,layout.cabinEnd,1];
  const sections=project.sections.map(section=>{
    const interval=section.t<=before[1]?0:section.t<=before[2]?1:2;
    const u=(section.t-before[interval])/(before[interval+1]-before[interval]);
    return {...section,t:after[interval]+u*(after[interval+1]-after[interval])};
  });
  sections[0].t=0;sections.at(-1)!.t=1;
  for(let i=1;i<sections.length-1;i++) sections[i].t=Math.max(sections[i-1].t+.015,sections[i].t);
  for(let i=sections.length-2;i>0;i--) sections[i].t=Math.min(sections[i+1].t-.015,sections[i].t);
  return {...project,layout,sections};
}

export function createProject(): Project {
  const rows = [
    ['Frente', 0, 1360, 680, 550, .75],
    ['Capô', .12, 1800, 820, 690, .78],
    ['Base do para-brisa', .32, 1860, 910, 780, .78],
    ['Cabine dianteira', .45, 1840, 1420, 830, .65],
    ['Cabine traseira', .65, 1840, 1400, 830, .66],
    ['Traseira superior', .82, 1820, 940, 780, .75],
    ['Traseira', 1, 1500, 760, 620, .78],
  ] as const;
  return {
    format: 'caetech-bodyworks', version: 3, units: 'mm',
    axes: 'X-longitudinal_Y-up_Z-lateral', name: 'Estudo 01',
    length: 4400, wheelbase: 2700, floor: 260,
    characterLines:[],
    endCaps:{front:{'roof-edge':90,shoulder:120,widest:140,rocker:120,underbody:90},rear:{'roof-edge':70,shoulder:100,widest:120,rocker:100,underbody:70}},
    wheelArches: { enabled: true, radius: 380, depth: 240 },
    layout: { architecture:'two-and-half-volume',enginePosition:'front',cabinStart:.32,cabinEnd:.72,
      volumes:{front:{width:1,height:1},cabin:{width:1,height:1},rear:{width:1,height:1}} },
    sections: rows.map(([name, t, width, roof, shoulder, roofRatio], i) => ({
      id: `section-${i + 1}`, name, t, width, roof, shoulder, roofRatio, profileControls:defaultProfileControls(),
    })),
  };
}

export function createHatchbackProject():Project {
  const p=createProject();
  const rows=[['Frente',0,1560,690,590,.78],['Capô',.12,1750,800,700,.76],['Base do para-brisa',.3,1810,950,840,.74],['Cabine dianteira',.44,1800,1470,960,.73],['Cabine traseira',.64,1790,1500,1000,.72],['Coluna traseira',.84,1770,1380,1020,.72],['Traseira',1,1620,1080,950,.76]] as const;
  return parseProject({...p,name:'Hatchback moderno · validação',length:4250,wheelbase:2620,floor:210,
    layout:{...p.layout,architecture:'two-volume',cabinStart:.28,cabinEnd:.94},wheelArches:{enabled:true,radius:350,depth:220},
    surfaceTreatments:{'roof-edge':{kind:'integrated',width:100},widest:{kind:'rounded',width:80},rocker:{kind:'marked',width:80}},
    sections:rows.map(([name,t,width,roof,shoulder,roofRatio],i)=>({id:`hatch-section-${i+1}`,name,t,width,roof,shoulder,roofRatio,profileControls:defaultProfileControls()}))});
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Projeto inválido.');
  return value as Record<string, unknown>;
}
function number(value: unknown, min: number, max: number, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw new Error(`${field}: valor fora do intervalo ${min}–${max}.`);
  return value;
}
function label(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 80) throw new Error(`${field}: nome inválido.`);
  return value;
}

// Reconstrói apenas os campos conhecidos; arquivos nunca são mesclados ao estado.
export function parseProject(input: unknown): Project {
  const p = record(input);
  if (p.format !== 'caetech-bodyworks' || ![1,2,3].includes(p.version as number) || p.units !== 'mm' || p.axes !== 'X-longitudinal_Y-up_Z-lateral')
    throw new Error('Formato, versão ou convenção de eixos não suportados.');
  const length = number(p.length, 2500, 6500, 'Comprimento');
  const floor = number(p.floor, 50, 450, 'Base da carroceria');
  // A V1 não tinha recortes: migrar sem alterar a forma salva pelo usuário.
  const arches = p.version === 1 ? { enabled: false, radius: 380, depth: 240 } : record(p.wheelArches);
  if (typeof arches.enabled !== 'boolean') throw new Error('Ativação dos arcos inválida.');
  const wheelArches = { enabled: arches.enabled,
    radius: number(arches.radius,340,500,'Raio dos arcos'),
    depth: number(arches.depth,100,400,'Profundidade dos arcos'),
    ...(arches.axles!==undefined?{axles:Object.fromEntries(Object.entries(record(arches.axles)).map(([axle,value])=>{
      if(axle!=='front'&&axle!=='rear')throw new Error('Eixo do arco inválido.');
      return [axle,parseWheelDesign(value)];
    }))}:{}) };
  if (!Array.isArray(p.sections) || p.sections.length < 4 || p.sections.length > 40)
    throw new Error('O projeto precisa ter entre 4 e 40 seções.');
  const sections = p.sections.map((value) => {
    const s = record(value);
    const roof = number(s.roof, floor + 150, 2400, 'Altura');
    const rawControls=Array.isArray(s.profileControls)?s.profileControls as unknown[]:null;
    if(p.version===3&&!rawControls) throw new Error('Controles micro ausentes no projeto V3.');
    const profileControls = rawControls ? profilePointIds.map(id=>{
      const found=rawControls.map(record).find((control)=>control.id===id);
      if (!found) return defaultProfileControls().find(control=>control.id===id)!;
      if(typeof found.crease!=='boolean') throw new Error('Aresta do perfil inválida.');
      return {id,dy:number(found.dy,-300,300,'Deslocamento vertical'),dz:number(found.dz,-300,300,'Deslocamento lateral'),
        tension:number(found.tension,-1,1,'Tensão do perfil'),crease:found.crease,roofInfluence:number(found.roofInfluence??0,0,1,'Influência transversal'),crown:number(found.crown??0,-200,200,'Curvatura transversal')};
    }):defaultProfileControls();
    return {
      id: label(s.id, 'ID'), name: label(s.name, 'Seção'),
      t: number(s.t, 0, 1, 'Posição'), width: number(s.width, 300, 2600, 'Largura'),
      roof, shoulder: number(s.shoulder, floor + 60, roof - 40, 'Ombro'),
      roofRatio: number(s.roofRatio, .3, .95, 'Largura superior'),
      profileControls,
      ...(s.profileBezier?{profileBezier:(()=>{if(!Array.isArray(s.profileBezier)||s.profileBezier.length!==5)throw new Error('Perfis Bézier inválidos.');return s.profileBezier.map(parseBezier);})()}:{}),
    };
  });
  if (sections[0].t !== 0 || sections.at(-1)!.t !== 1 || new Set(sections.map(s => s.id)).size !== sections.length)
    throw new Error('Extremidades ou identificadores de seção inválidos.');
  if (sections.some((s, i) => i > 0 && s.t - sections[i - 1].t < .015 - 1e-9))
    throw new Error('As seções precisam estar ordenadas e separadas.');
  if(p.version===3&&!p.layout) throw new Error('Layout macro ausente no projeto V3.');
  const rawLayout=p.version===3?record(p.layout):null;
  const rawVolumes=rawLayout?.volumes?record(rawLayout.volumes):null;
  const architectures=['one-volume','two-volume','two-and-half-volume','three-volume'];
  const enginePositions=['front','front-mid','rear-mid','rear'];
  if(p.version===3&&(!architectures.includes(String(rawLayout?.architecture))||!enginePositions.includes(String(rawLayout?.enginePosition))||!rawVolumes))
    throw new Error('Arquitetura, posição do motor ou volumes macro inválidos.');
  const volume=(key:'front'|'cabin'|'rear')=>{
    const raw=rawVolumes?.[key]?record(rawVolumes[key]):null;
    if(p.version===3&&!raw) throw new Error(`Volume ${key} ausente no projeto V3.`);
    return {width:number(raw?.width??1,.7,1.3,`Largura do volume ${key}`),height:number(raw?.height??1,.7,1.3,`Altura do volume ${key}`)};
  };
  const layout:DesignLayout={
    architecture:(architectures.includes(String(rawLayout?.architecture))?rawLayout!.architecture:'two-and-half-volume') as DesignLayout['architecture'],
    enginePosition:(enginePositions.includes(String(rawLayout?.enginePosition))?rawLayout!.enginePosition:'front') as DesignLayout['enginePosition'],
    cabinStart:number(rawLayout?.cabinStart??.32,.05,.9,'Início da cabine'),
    cabinEnd:number(rawLayout?.cabinEnd??.72,.1,.98,'Fim da cabine'),
    volumes:{front:volume('front'),cabin:volume('cabin'),rear:volume('rear')},
    ...(rawLayout?.volumeBezier?{volumeBezier:Object.fromEntries(Object.entries(record(rawLayout.volumeBezier)).filter(([id])=>['front','cabin','rear'].includes(id)).map(([id,curve])=>[id,parseBezier(curve)]))}:{}),
  };
  if(layout.cabinEnd-layout.cabinStart<.08-1e-9) throw new Error('A cabine precisa ocupar pelo menos 8% do comprimento.');
  const characterLines:CharacterLine[]=Array.isArray(p.characterLines)?p.characterLines.map(value=>{
    const line=record(value);
    if(typeof line.enabled!=='boolean'||!Array.isArray(line.points)||line.points.length<2||line.points.length>80)throw new Error('Character line inválida.');
    const points=line.points.map(value=>{const point=record(value);return {t:number(point.t,0,1,'Posição da linha'),height:number(point.height,150,2400,'Altura da linha')};});
    if(points.some((point,i)=>i>0&&point.t<=points[i-1].t))throw new Error('Pontos da linha fora de ordem.');
    let flow:CharacterLine['flow'];
    if(line.flow!==undefined){const f=record(line.flow);if(!['parallel','converge','diverge'].includes(String(f.mode)))throw new Error('Relação entre linhas inválida.');const start=number(f.start,0,.9,'Início do Flow'),end=number(f.end,.1,1,'Fim do Flow');if(end-start<.1)throw new Error('Região do Flow muito curta.');flow={source:label(f.source,'Linha principal'),mode:f.mode as NonNullable<CharacterLine['flow']>['mode'],strength:number(f.strength,0,1,'Influência do Flow'),offset:number(f.offset,-600,600,'Distância entre linhas'),start,end};}
    return {id:label(line.id,'ID da linha'),name:label(line.name,'Nome da linha'),enabled:line.enabled,depth:number(line.depth,-100,100,'Relevo'),influence:number(line.influence,30,600,'Influência'),continuity:number(line.continuity,0,1,'Continuidade'),points,bezier:line.bezier?parseBezier(line.bezier):undefined,...(flow?{flow}:{})};
  }):[];
  if(characterLines.length>16||new Set(characterLines.map(l=>l.id)).size!==characterLines.length)throw new Error('Character lines inválidas.');
  for(const line of characterLines){const visited=new Set<string>();let current:CharacterLine|undefined=line;while(current?.flow){if(visited.has(current.id))throw new Error('O Surface Flow não permite ciclos entre linhas.');visited.add(current.id);const id:string=current.flow.source;current=characterLines.find(l=>l.id===id);if(!current)throw new Error('Linha principal do Surface Flow não encontrada.');}}
  const parsed:Project = {
    format: 'caetech-bodyworks', version: 3, units: 'mm', axes: 'X-longitudinal_Y-up_Z-lateral',
    ...(p.modularBody===undefined?{}:{modularBody:parseModularBody(p.modularBody)}),
    ...(p.sideWindows===undefined?{}:{sideWindows:parseSideWindows(p.sideWindows)}),
    ...(p.refinement===undefined?{}:{refinement:(()=>{if(record(p.refinement).version!==1)throw new Error('Versão do refinamento inválida.');return {version:1 as const};})()}),
    ...(p.refineLocks===undefined?{}:{refineLocks:parseRefineLocks(p.refineLocks)}),
    ...(p.visualLanguage===undefined?{}:{visualLanguage:parseVisualLanguage(p.visualLanguage)}),
    ...(p.surfaceLoops===undefined?{}:{surfaceLoops:parseSurfaceLoops(p.surfaceLoops)}),
    name: label(p.name, 'Projeto'), length, floor, wheelArches,
    wheelbase: number(p.wheelbase, 1400, length - 600, 'Entre-eixos'), sections, layout, characterLines,
    ...(p.frontOverhang!==undefined?{frontOverhang:number(p.frontOverhang,300,length-number(p.wheelbase,1400,length-600,'Entre-eixos')-300,'Overhang dianteiro')}:{}),
    ...(p.surfaceTreatments?{surfaceTreatments:Object.fromEntries(Object.entries(record(p.surfaceTreatments)).filter(([id])=>profilePointIds.includes(id as ProfilePointId)).map(([id,value])=>{const raw=record(value);if(!['marked','rounded','integrated'].includes(raw.kind as string))throw new Error('Tratamento de superfície inválido.');return [id,{kind:raw.kind as SurfaceTreatment['kind'],width:number(raw.width,20,400,'Largura da transição')}];}))}:{}),
    ...(p.transitionBezier?{transitionBezier:Object.fromEntries(Object.entries(record(p.transitionBezier)).filter(([id])=>['roof','width','shoulder'].includes(id)).map(([id,curve])=>[id,parseBezier(curve)]))}:{}),
    ...(p.endBezier?{endBezier:Object.fromEntries((['front','rear'] as const).filter(end=>record(p.endBezier)[end]!==undefined).map(end=>[end,Object.fromEntries(Object.entries(record(record(p.endBezier)[end])).filter(([id])=>profilePointIds.includes(id as ProfilePointId)).map(([id,curve])=>[id,parseBezier(curve)]))]))}:{}),
    ...(p.endSilhouette?{endSilhouette:Object.fromEntries(Object.entries(record(p.endSilhouette)).filter(([id])=>['front','rear'].includes(id)).map(([id,curve])=>[id,parseBezier(curve)]))}:{}),
    ...(p.endFlow?{endFlow:Object.fromEntries(Object.entries(record(p.endFlow)).filter(([id])=>['front','rear'].includes(id)).map(([id,value])=>[id,number(value,0,1,'Integração da extremidade')]))}:{}),
    ...(p.endCaps?{endCaps:Object.fromEntries((['front','rear'] as const).map(end=>{
      const values=record(record(p.endCaps)[end]);
      return [end,Object.fromEntries(profilePointIds.filter(id=>values[id]!==undefined).map(id=>[id,number(values[id],0,400,'Avanço do arco')]))];
    })) as Project['endCaps']}:{}),
    ...(p.designBezier?{designBezier:Object.fromEntries(Object.entries(record(p.designBezier)).filter(([id])=>profilePointIds.includes(id as ProfilePointId)).map(([id,curve])=>[id,parseBezier(curve)]))}:{}),
  };
  if(parsed.sideWindows?.enabled)windowOutlines(parsed,parsed.sideWindows);
  if(parsed.surfaceLoops?.length)validateSurfaceCuts(parsed);
  return parsed;
}

export function readProject(text: string): Project {
  if (text.length > 1_000_000) throw new Error('Arquivo de projeto excede 1 MB.');
  return parseProject(JSON.parse(text));
}
export function serializeProject(project: Project): string {
  return JSON.stringify(parseProject(project), null, 2) + '\n';
}

export function insertSection(p: Project, afterId: string, id: string): Project {
  if (p.sections.length >= 40) throw new Error('Limite de 40 seções atingido.');
  const index = p.sections.findIndex(s => s.id === afterId);
  const a = p.sections[index], b = p.sections[index + 1];
  if (!a || !b || b.t - a.t < .03) throw new Error('Não há espaço para inserir uma seção aqui.');
  const section: Section = {
    id, name: 'Nova seção', t: (a.t + b.t) / 2, width: (a.width + b.width) / 2,
    roof: (a.roof + b.roof) / 2, shoulder: (a.shoulder + b.shoulder) / 2,
    roofRatio: (a.roofRatio + b.roofRatio) / 2,
    ...(a.profileBezier||b.profileBezier?{profileBezier:Array.from({length:5},(_,i)=>blendBezier(a.profileBezier?.[i],b.profileBezier?.[i],.5))}:{}),
    profileControls:defaultProfileControls().map(control=>{
      const ca=a.profileControls.find(c=>c.id===control.id)??control,cb=b.profileControls.find(c=>c.id===control.id)??control;
      return {...control,dy:(ca.dy+cb.dy)/2,dz:(ca.dz+cb.dz)/2,tension:(ca.tension+cb.tension)/2,crease:ca.crease&&cb.crease,roofInfluence:((ca.roofInfluence??0)+(cb.roofInfluence??0))/2,crown:((ca.crown??0)+(cb.crown??0))/2};
    }),
  };
  return parseProject({ ...p, sections: [...p.sections.slice(0, index + 1), section, ...p.sections.slice(index + 1)] });
}

export function duplicateSection(p: Project, sourceId: string, id: string): Project {
  if (p.sections.length >= 40) throw new Error('Limite de 40 seções atingido.');
  const index=p.sections.findIndex(section=>section.id===sourceId),source=p.sections[index];
  if(!source) throw new Error('Seção não encontrada.');
  const after=index<p.sections.length-1,neighbor=p.sections[after?index+1:index-1];
  if(!neighbor) throw new Error('Não há outra seção para duplicar este perfil.');
  const gap=Math.abs(neighbor.t-source.t);
  if(gap<.03) throw new Error('Não há espaço mínimo para duplicar a seção.');
  const copy:Section={...source,id,name:`Cópia de ${source.name}`.slice(0,80),t:(source.t+neighbor.t)/2};
  const insertAt=after?index+1:index;
  return parseProject({...p,sections:[...p.sections.slice(0,insertAt),copy,...p.sections.slice(insertAt)]});
}
