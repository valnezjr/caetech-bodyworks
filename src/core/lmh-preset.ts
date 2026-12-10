import {roundCanopyProfiles} from './canopy-profile.ts';
import {autoSideWindows} from './auto-windows.ts';
import {createSurfaceLoop} from './surface-loops.ts';
import {presetCurve} from './preset-curves.ts';
import {createProject,defaultProfileControls,parseProject} from './project.ts';
import type {ProfilePointId} from './project.ts';
import type {Vec2} from './bezier.ts';
import {createSideWindows} from './side-windows.ts';

// Referências adicionais: https://toyotagazooracing.com/wec/cars/2025/
// https://www.24h-lemans.com/en/news/24-hours-of-le-mans-ferrari-499p-the-future-is-now-57028
// Leitura de forma: 499P (FIA WEC, lançamento 2022) e 9X8 (Peugeot, 2021/22).
// https://www.fiawec.com/en/news/la-ferrari-499p/7470
// https://www.media.stellantis.com/em-en/peugeot-sport/press/new-peugeot-9x8-hypercar-designed-to-race-1632572845
// As coordenadas abaixo são autoria estimada pelas vistas, não medições oficiais.
// Centro: nariz/capô/canopy/cobertura. Greenhouse: bordo da cabine estreita.
// Beltline: pé da cabine/canal interno. Shoulder: cristas das rodas/pontões.
// Rocker: rebaixo dos pontões. Assoalho: borda inferior larga.
// t, nome, largura, centro Y, greenhouse Y/Z, beltline Y/Z, ombro Y/Z, rocker Y/Z.
type Station=readonly [number,string,number,number,number,number,number,number,number,number,number,number];
const stations:readonly Station[]=[
 [0,'Plano frontal',1940,430,420,420,395,710,370,945,135,930],
 [.035,'Nariz',1990,465,450,430,490,710,550,965,145,950],
 [.085,'Entrada dos para-lamas',2000,485,470,435,620,725,710,975,155,950],
 [.14,'Crista dianteira · início',2000,500,485,440,720,735,770,975,170,940],
 [.2,'Eixo dianteiro',2000,510,495,445,740,745,785,975,180,930],
 [.265,'Base do para-brisa',1990,585,560,450,700,735,755,970,185,900],
 [.32,'Para-brisa',1980,865,780,420,650,690,665,965,190,885],
 [.37,'Topo do para-brisa',1970,1035,910,410,640,670,620,960,195,875],
 [.425,'Canopy',1960,1100,955,405,645,670,615,955,195,870],
 [.485,'Queda da cabine',1960,1080,935,395,650,675,625,955,195,870],
 [.55,'Fim da cabine',1970,910,800,360,660,700,660,960,195,880],
 [.615,'Cobertura do motor',1980,715,685,350,675,735,710,965,195,900],
 [.68,'Canal traseiro',1990,660,640,340,710,750,755,970,190,925],
 [.74,'Crista traseira · início',2000,650,630,340,755,755,795,975,180,940],
 [.82,'Eixo traseiro',2000,645,625,340,765,760,810,975,170,950],
 [.88,'Crista traseira · saída',2000,640,620,350,750,765,795,975,160,950],
 [.935,'Cauda',2000,625,605,370,700,775,735,975,145,950],
 [.97,'Plano traseiro',1990,605,585,390,645,790,670,970,135,945],
 [1,'Fechamento traseiro',1980,590,570,410,545,800,520,965,130,940],
];
const curveThrough=(values:Vec2[])=>presetCurve(stations.map(row=>row[0]),values);
export function createLMHProject(){
 const p=createProject(),floor=80;
 const sections=stations.map(([t,name,width,roof],i)=>({id:`lmh-section-${i+1}`,name,t,width,roof,
  shoulder:Math.min(roof-60,540),roofRatio:.4,
  profileControls:defaultProfileControls().map(c=>({...c,crease:c.id==='rocker'||c.id==='underbody',tension:0,roofInfluence:0}))}));
 const targets:Partial<Record<ProfilePointId,Vec2[]>>={};
 for(const [id,yIndex,zIndex] of [['roof-edge',4,5],['shoulder',6,7],['widest',8,9],['rocker',10,11]] as const){
  targets[id]=stations.map((row,i)=>{
   const s=sections[i],w=s.width/2;
   const baseline:Vec2=id==='roof-edge'?[s.roof-25,w*s.roofRatio]:id==='shoulder'?[s.shoulder,w*.94]:id==='widest'?[floor+(s.shoulder-floor)*.72,w]:[floor+55,w*.94];
   return [Number(row[yIndex])-baseline[0],Number(row[zIndex])-baseline[1]];
  });
 }
 targets.underbody=sections.map(s=>[0,s.width*.15]);
 let body=parseProject({...p,name:'Base LMH · endurance',refinement:{version:1},floor,length:5000,wheelbase:3100,frontOverhang:1000,
  layout:{...p.layout,architecture:'three-volume',enginePosition:'rear-mid',cabinStart:.265,cabinEnd:.58},
  surfaceTreatments:{'roof-center':{kind:'rounded',width:180},'roof-edge':{kind:'rounded',width:150},shoulder:{kind:'rounded',width:180},widest:{kind:'rounded',width:150}},
  sections,designBezier:Object.fromEntries(Object.entries(targets).map(([id,values])=>[id,curveThrough(values!)])),
  endCaps:{front:{'roof-edge':110,shoulder:135,widest:60,rocker:35,underbody:100},rear:{'roof-edge':35,shoulder:45,widest:55,rocker:65,underbody:90}},
  wheelArches:{enabled:true,radius:350,depth:260}});
 body=roundCanopyProfiles(body);
 body.sideWindows={...createSideWindows(body),enabled:false,flatness:0,recess:1,trimWidth:6,opacity:.92,roughness:.14,glassColor:'#101b25',trimColor:'#111419',pillarFinish:'paint'};
 body.sideWindows={...autoSideWindows({...body,sideWindows:{...body.sideWindows!,count:1}}),flatness:0,recess:1,trimWidth:6};
 body.surfaceLoops=[
  createSurfaceLoop([[.273,0],[.287,.96],[.362,.96],[.389,0]],'window','Para-brisa','lmh-windshield',false,true),
 ].map(loop=>({...loop,cornerRadii:loop.contour.knots.slice(0,-1).map(()=>70)}));
 return parseProject(body);
}
