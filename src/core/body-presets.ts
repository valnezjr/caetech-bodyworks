import {createProject,defaultProfileControls,parseProject} from './project.ts';
import type {Project} from './project.ts';
import {createSupercarProject} from './supercar-preset.ts';
import {createLMHProject} from './lmh-preset.ts';

export const bodyPresets=[
  {id:'hatch-modern',label:'Hatch · contemporâneo',description:'Capô curto, para-brisa inclinado, cabine avançada e traseira alta.'},
  {id:'suv-modern',label:'SUV · contemporâneo',description:'Capô alto, postura elevada, cabine ampla e traseira vertical.'},
  {id:'sedan-modern',label:'Sedã · contemporâneo',description:'Frente baixa, cabine fluida e porta-malas curto.'},
  {id:'supercar',label:'Supercarro / hipercarro',description:'Motor central, cabine baixa, nariz afilado, cintura esculpida e ombros traseiros largos.'},
  {id:'lmh',label:'LMH · protótipo',description:'Canopy estreito, pontões rebaixados e para-lamas elevados. Linhas estudadas nas referências 499P e 9X8.'},
  {id:'hatch-classic',label:'Hatch · clássico',description:'Capô plano, pilares mais retos e volumes bem definidos.'},
] as const;
export type BodyPresetId=typeof bodyPresets[number]['id'];
type Row=readonly [string,number,number,number,number,number];
interface Base {length:number;wheelbase:number;front:number;floor:number;start:number;end:number;architecture:Project['layout']['architecture'];rows:readonly Row[]}
const bases:Record<Exclude<BodyPresetId,'lmh'|'supercar'>,Base>={
  'hatch-modern':{length:4300,wheelbase:2680,front:800,floor:210,start:.29,end:.94,architecture:'two-volume',rows:[
    ['Nariz',0,1480,740,640,.83],['Borda do capô',.055,1730,800,690,.82],['Capô',.18,1810,890,770,.79],['Base da coluna A',.31,1830,1000,850,.75],['Topo da coluna A',.43,1810,1480,960,.71],['Teto',.61,1800,1510,1000,.72],['Coluna C',.82,1780,1430,1050,.73],['Encontro da tampa',.94,1700,1280,1040,.75],['Traseira',1,1610,1170,990,.78],
  ]},
  'suv-modern':{length:4650,wheelbase:2800,front:880,floor:280,start:.32,end:.94,architecture:'two-volume',rows:[
    ['Nariz',0,1640,950,820,.84],['Borda do capô',.055,1840,1030,880,.83],['Capô',.19,1930,1130,970,.79],['Base da coluna A',.33,1940,1230,1080,.76],['Topo da coluna A',.45,1920,1710,1150,.73],['Teto',.64,1910,1760,1190,.74],['Coluna C',.84,1880,1690,1220,.74],['Encontro da tampa',.95,1810,1560,1220,.76],['Traseira',1,1740,1440,1150,.79],
  ]},
  'sedan-modern':{length:4770,wheelbase:2820,front:900,floor:200,start:.3,end:.79,architecture:'three-volume',rows:[
    ['Nariz',0,1510,700,600,.83],['Borda do capô',.055,1760,780,670,.81],['Capô',.18,1850,890,760,.77],['Base da coluna A',.3,1870,1000,850,.74],['Topo da coluna A',.43,1850,1430,950,.69],['Teto',.59,1840,1470,990,.7],['Coluna C',.73,1830,1320,1000,.72],['Porta-malas',.86,1800,1010,910,.79],['Traseira',1,1630,900,800,.82],
  ]},
  'hatch-classic':{length:3950,wheelbase:2450,front:730,floor:220,start:.34,end:.89,architecture:'two-volume',rows:[
    ['Frente',0,1420,740,640,.8],['Borda do capô',.07,1620,800,690,.8],['Capô',.24,1660,830,720,.78],['Base da coluna A',.35,1670,900,780,.75],['Topo da coluna A',.45,1650,1370,850,.7],['Teto',.69,1640,1390,890,.71],['Coluna C',.87,1610,1260,930,.72],['Traseira',1,1500,1020,870,.76],
  ]},
};

// A base apenas fornece autoria inicial: nenhum identificador de preset fica no projeto.
export function createBodyPreset(id:BodyPresetId):Project {
  if(id==='supercar')return createSupercarProject();
  if(id==='lmh')return createLMHProject();
  const b=bases[id],definition=bodyPresets.find(p=>p.id===id);
  if(!b||!definition)throw new Error('Base de carroceria inválida.');
  const p=createProject();
  return parseProject({...p,name:`Base ${definition.label}`,length:b.length,wheelbase:b.wheelbase,frontOverhang:b.front,floor:b.floor,
    layout:{...p.layout,architecture:b.architecture,cabinStart:b.start,cabinEnd:b.end},
    wheelArches:{enabled:true,radius:350,depth:220},
    endCaps:{front:{'roof-edge':45,shoulder:95,widest:125,rocker:100,underbody:65},rear:{'roof-edge':35,shoulder:55,widest:70,rocker:65,underbody:40}},
    sections:b.rows.map(([name,t,width,roof,shoulder,roofRatio],i)=>({id:`base-section-${i+1}`,name,t,width,roof,shoulder,roofRatio,profileControls:defaultProfileControls()}))});
}
