import {presetCurve} from './preset-curves.ts';
import type {Vec2} from './bezier.ts';
import type {ProfilePointId} from './project.ts';
import {createProject,defaultProfileControls,parseProject} from './project.ts';
import {createSurfaceLoop} from './surface-loops.ts';
import {createSideWindows} from './side-windows.ts';
// Autoria genérica de motor central: nariz baixo, cabine avançada, traseira
// larga e cobertura do motor. Não é uma réplica de um modelo comercial.
// t, largura, centro Y, Greenhouse Y/Z, Beltline Y/Z, Shoulder Y/Z, Rocker Z.
const stations=[
 [0,1840,480,470,570,450,785,430,910,870],
 [.045,1930,525,510,600,540,795,555,955,900],
 [.12,1990,565,550,615,680,805,735,980,925],
 [.215,2000,590,575,625,715,815,775,985,920],
 [.28,1980,650,625,645,730,815,770,975,890],
 [.32,1960,820,785,650,745,805,765,965,865],
 [.39,1940,1130,1080,625,760,790,755,955,845],
 [.45,1940,1200,1140,610,770,790,760,955,835],
 [.52,1950,1190,1130,615,780,800,775,960,840],
 [.59,1990,1090,1030,620,800,825,810,980,860],
 [.66,2030,920,870,580,820,855,865,1000,910],
 [.73,2040,830,795,530,815,875,875,1005,950],
 [.805,2040,790,765,535,790,885,855,1005,970],
 [.89,2020,760,740,550,750,880,795,995,955],
 [.965,1970,730,710,580,705,865,735,970,930],
 [1,1930,700,680,595,660,850,640,950,910],
] as const;
const names=['Plano frontal','Nariz','Capô','Eixo dianteiro','Base do para-brisa','Coluna A','Topo do para-brisa','Teto','Cabine','Queda da cabine','Cobertura do motor','Ombros traseiros','Eixo traseiro','Cauda','Plano traseiro','Fechamento traseiro'];
export function createSupercarProject(){
 const p=createProject(),floor=130;
 const targets:Partial<Record<ProfilePointId,Vec2[]>>={};
 const body=parseProject({...p,name:'Base Supercarro / hipercarro',length:4680,wheelbase:2760,frontOverhang:1006,floor,
  layout:{...p.layout,architecture:'three-volume',enginePosition:'rear-mid',cabinStart:.28,cabinEnd:.66},
  refinement:{version:1},endFlow:{front:.75,rear:.7},
  surfaceTreatments:{'roof-center':{kind:'rounded',width:180},'roof-edge':{kind:'rounded',width:160},shoulder:{kind:'rounded',width:200},widest:{kind:'rounded',width:160}},
  endCaps:{front:{'roof-edge':100,shoulder:120,widest:70,rocker:45,underbody:90},rear:{'roof-edge':45,shoulder:55,widest:65,rocker:75,underbody:95}},
  wheelArches:{enabled:true,radius:350,depth:230},
  sections:stations.map(([t,width,roof,gy,gz,by,bz,sy,sz,rz],i)=>{
   const shoulder=Math.min(roof-60,690),w=width/2,ratio=.58,targetsAtSection={
    'roof-edge':[gy-(roof-25),gz-w*ratio],shoulder:[by-shoulder,bz-w*.94],widest:[sy-(floor+(shoulder-floor)*.72),sz-w],rocker:[0,rz-w*.94],underbody:[0,w*.12],
   };
   for(const [id,value]of Object.entries(targetsAtSection))((targets[id as ProfilePointId]??=[]).push(value as Vec2));
   return {id:`supercar-section-${i+1}`,name:names[i],t,width,roof,shoulder,roofRatio:ratio,profileControls:defaultProfileControls().map(c=>({...c,crease:c.id==='rocker'||c.id==='underbody'}))};
  })});
 body.designBezier=Object.fromEntries(Object.entries(targets).map(([id,values])=>[id,presetCurve(stations.map(row=>row[0]),values!)]));
 body.sideWindows={...createSideWindows(body),enabled:false,flatness:0,recess:1,opacity:.9,glassColor:'#14232d',trimColor:'#101519',roughness:.15};
 body.surfaceLoops=[
  createSurfaceLoop([[.295,0],[.308,.88],[.375,.88],[.389,0]],'window','Para-brisa','supercar-windshield',false,true),
  createSurfaceLoop([[.337,1.78],[.402,1.12],[.523,1.12],[.607,1.8]],'window','Janelas laterais','supercar-side-windows',true),
  createSurfaceLoop([[.548,0],[.555,.85],[.635,.9],[.65,0]],'window','Vigia','supercar-rear-window',false,true),
 ].map(loop=>({...loop,cornerRadii:loop.contour.knots.slice(0,-1).map(()=>35)}));
 return parseProject(body);
}
