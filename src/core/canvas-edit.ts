import {wheelDesign,parseWheelDesign} from './wheel-design.ts';
import {wheelArchIssues} from './geometry.ts';
import {wheelCanvasPaths,putWheelCurve} from './wheel-canvas.ts';
import type {WheelCurveMode,WheelCanvasControl} from './wheel-canvas.ts';
import type {MeshData} from './geometry.ts';
import type {Axle} from './wheel-design.ts';
import {constrainEdit} from './edit-constraints.ts';
import {windowControlCurves,windowOutlines,parseSideWindows} from './side-windows.ts';
import {windowSurfacePoint} from './geometry.ts';
import {endCurveBase,endArcPoint,endLinePoint} from './end-caps.ts';
import {emptyCurve,evaluateBezier,resizeBezier,resizePhysical,physicalControl,baseControl,controlU} from './bezier.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
import {characterHeight,deformBodyPoint,surfaceProfilePoint,sampleSection,sectionPoints,sectionProfile,designCurveBase,profileCurveBase,endSilhouettePoint} from './geometry.ts';
import type {Project,ProfilePointId} from './project.ts';
export type Point3=[number,number,number];
export interface CanvasTool {layer:'macro'|'meso'|'micro';kind:'envelope'|'transition'|'design'|'profile'|'character'|'window'|'wheel';wheelAxle?:Axle;wheelMode?:WheelCurveMode;wheelSection?:number;wheelSide?:1|-1;wheelMesh?:MeshData;volume:'front'|'cabin'|'rear';parameter:'roof'|'width'|'shoulder';line:ProfilePointId;section:string;character:string;windowSide?:number}
export interface CanvasPath {id:string;label:string;curve:BezierCurve;point:(u:number)=>Point3;gain:(u:number)=>Vec2;range:[number,number];profile:boolean;axis:number;end?:'front'|'rear';meridian?:boolean;window?:{pane:number;side:number};closed?:boolean;mirrored?:boolean;wheel?:WheelCanvasControl;joinedEndpoints?:boolean;arcBase?:(u:number)=>Point3;basePoint?:(u:number)=>Point3}
export const lineLabels:Record<ProfilePointId,string>={'roof-center':'Silhouette','roof-edge':'Greenhouse',shoulder:'Beltline',widest:'Shoulder line',rocker:'Rocker',underbody:'Assoalho'};
const indices:Record<ProfilePointId,number>={'roof-center':0,'roof-edge':1,shoulder:2,widest:3,rocker:4,underbody:5};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function moveJunctionX(curve:BezierCurve,index:number,dx:number){
  if(Math.abs(dx)<1e-8)return;
  const k=curve.knots[index];curve.basis='physical';
  k.axial??={value:0,incoming:0,outgoing:0};
  for(const field of ['value','incoming','outgoing'] as const)k.axial[field]=clamp(k.axial[field]+dx,-1000,1000);
}
export function guidePoint(p:Project,t:number,index:number):Point3{
  const s=sampleSection(p,t),corners=sectionPoints(p,s);
  return deformBodyPoint(p,index<5?surfaceProfilePoint(p,s,index,corners[index],corners[index+1],0):corners[index]);
}
export function characterPoint(p:Project,id:string,u:number):Point3 {
  const l=p.characterLines.find(l=>l.id===id);if(!l)return [(u-.5)*p.length,p.floor,0];
      const s=sampleSection(p,u),height=characterHeight(l,u,p),points=sectionProfile(p,s).slice(0,31);let z=0;
      for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(height>=Math.min(a[1],b[1])&&height<=Math.max(a[1],b[1]))z=Math.max(z,a[2]+(b[2]-a[2])*(height-a[1])/(b[1]-a[1]||1));}
      return deformBodyPoint(p,[(u-.5)*p.length,height,z]);
}
export function canvasPaths(p:Project,tool:CanvasTool):CanvasPath[]{
  const ranges={front:[0,p.layout.cabinStart],cabin:[p.layout.cabinStart,p.layout.cabinEnd],rear:[p.layout.cabinEnd,1]} as const;
  const make=(id:string,label:string,curve:BezierCurve,point:(u:number)=>Point3,gain:(u:number)=>Vec2,range:[number,number]=[0,1],axis=0):CanvasPath=>({id,label,curve,point,gain,range,profile:false,axis});
  if(tool.kind==='wheel')return wheelCanvasPaths(p,tool.wheelAxle??'front',tool.wheelMode??'opening',tool.wheelSection??3,tool.wheelSide??1,tool.wheelMesh);
  if(tool.kind==='window'){
    if(!p.sideWindows?.enabled)return [];
    return [tool.windowSide??-1].flatMap(side=>windowControlCurves(p).map((curve,pane)=>({...make(`window-${side}-${pane}`,`Janela ${pane+1} · ${side===1?'lado direito':'lado esquerdo'}`,curve,u=>windowSurfacePoint(p,evaluateBezier(curve,u),side),()=>[1,0]),closed:true,joinedEndpoints:true,window:{pane,side}})));
  }
  if(tool.kind==='profile'){
    const section=p.sections.find(s=>s.id===tool.section);if(!section)return [];
    const corners=sectionPoints(p,section);
    return Array.from({length:5},(_,i)=>({...make(`profile-${i}`,`Perfil · ${section.name}`,section.profileBezier?.[i]??emptyCurve(),u=>deformBodyPoint(p,surfaceProfilePoint(p,section,i,corners[i],corners[i+1],u)),()=>[1,1]),profile:true,basePoint:u=>profileCurveBase(p,section,i,corners[i],corners[i+1],u)}));
  }
  if(tool.kind==='design'){
    const curve=p.designBezier?.[tool.line]??emptyCurve([0,.2,.4,.6,.8,1]);
    const side=make(`design-${tool.line}`,lineLabels[tool.line],curve,u=>guidePoint(p,u,indices[tool.line]),()=>[1,tool.line==='roof-center'?0:1]);
    side.basePoint=u=>designCurveBase(p,u,indices[tool.line]);
    if(tool.line==='roof-center')return [{...side,joinedEndpoints:!!(p.endCaps||p.endBezier||p.endSilhouette)},...(['front','rear'] as const).map(end=>({...make(`silhouette-${end}`,`Silhouette · ${end==='front'?'dianteira':'traseira'}`,p.endSilhouette?.[end]??emptyCurve([0,.25,.5,.75,1]),u=>endSilhouettePoint(p,end,u),()=>[1,1]),end,meridian:true,basePoint:(u:number)=>endSilhouettePoint(p,end,u,false)}))];
    const cap=(end:'front'|'rear'):CanvasPath=>{
      const a=guidePoint(p,end==='front'?0:1,indices[tool.line]),b:Point3=[a[0],a[1],-a[2]];
      return {...make(`design-${tool.line}-${end}`,`${lineLabels[tool.line]} · ${end==='front'?'frente':'traseira'}`,p.endBezier?.[end]?.[tool.line]??emptyCurve([0,.25,.5,.75,1]),u=>endLinePoint(p,end,tool.line,a,b,u),()=>[1,1]),end,
        basePoint:u=>endCurveBase(p,end,tool.line,a,b,u),arcBase:u=>endCurveBase(p,end,tool.line,a,b,u)};
    };
    side.label+= ' · loop';side.joinedEndpoints=true;
    return [side,cap('rear'),{...side,id:`${side.id}-opposite`,label:`${side.label} · lado oposto`,mirrored:true,basePoint:u=>{const [x,y,z]=side.basePoint!(u);return [x,y,-z];},point:u=>{const [x,y,z]=side.point(u);return [x,y,-z];},gain:()=>[1,-1]},cap('front')];
  }
  if(tool.kind==='character'){
    const l=p.characterLines.find(l=>l.id===tool.character)??p.characterLines[0];if(!l)return [];
    return [make(`character-${l.id}`,l.name,l.bezier??emptyCurve([0,.2,.4,.6,.8,1]),u=>{
      return characterPoint(p,l.id,u);
    },()=>[1,0])];
  }
  const index=tool.parameter==='width'?3:tool.parameter==='shoulder'?2:0;
  if(tool.kind==='transition')return [make(`meso-${tool.parameter}`,`Meso · ${tool.parameter==='width'?'Largura':tool.parameter==='shoulder'?'Ombro':'Altura'}`,p.transitionBezier?.[tool.parameter]??emptyCurve([0,.5,1]),u=>guidePoint(p,u,index),u=>{
    if(tool.parameter!=='width')return [1,0];const original=guidePoint(p,u,index),changed={...p,transitionBezier:{...p.transitionBezier,[tool.parameter]:emptyCurve()}};const current=evaluateBezier(p.transitionBezier?.[tool.parameter],u)[0];
    if(Math.abs(current)>1e-5)return [(original[2]-guidePoint(changed,u,index)[2])/current,0];
    const cleanCurve=emptyCurve();cleanCurve.knots.forEach(k=>{k.value=[1,0];k.incoming=[1,0];k.outgoing=[1,0];});const shifted={...p,transitionBezier:{...p.transitionBezier,width:cleanCurve}};return [guidePoint(shifted,u,index)[2]-guidePoint(changed,u,index)[2],0];
  })];
  const [start,end]=ranges[tool.volume],width=tool.parameter==='width';
  return [make(`macro-${tool.volume}`,`Macro · ${tool.volume==='front'?'Frente':tool.volume==='rear'?'Traseira':'Cabine'}`,p.layout.volumeBezier?.[tool.volume]??emptyCurve([0,.5,1]),u=>guidePoint(p,start+(end-start)*u,index),u=>{
    const t=start+(end-start)*u,blend=.06,smooth=(a:number,b:number,v:number)=>{const q=clamp((v-a)/(b-a),0,1);return q*q*(3-2*q);};
    const a=smooth(p.layout.cabinStart-blend,p.layout.cabinStart+blend,t),b=smooth(p.layout.cabinEnd-blend,p.layout.cabinEnd+blend,t);
    const weight=tool.volume==='front'?1-a:tool.volume==='rear'?b:a*(1-b);
    return [width?Math.max(.05,weight/2):Math.max(.05,weight),0];
  },[start,end],width?1:0)];
}
export function putCanvasCurves(p:Project,tool:CanvasTool,curves:BezierCurve[]):Project{
  if(tool.kind==='wheel')return putWheelCurve(p,tool.wheelAxle??'front',tool.wheelMode??'opening',tool.wheelSection??3,curves[0]);
  if(tool.kind==='window'){
    const before=canvasPaths(p,tool),contours={...p.sideWindows!.contours};curves.forEach((curve,i)=>{if(JSON.stringify(curve)!==JSON.stringify(before[i].curve))contours[String(before[i].window!.pane)]=curve;});
    return {...p,sideWindows:{...p.sideWindows!,contours}};
  }
  if(tool.kind==='envelope')return {...p,layout:{...p.layout,volumeBezier:{...p.layout.volumeBezier,[tool.volume]:curves[0]}}};
  if(tool.kind==='transition')return {...p,transitionBezier:{...p.transitionBezier,[tool.parameter]:curves[0]}};
  if(tool.kind==='design'){
    if(tool.line==='roof-center')return {...p,designBezier:{...p.designBezier,[tool.line]:curves[0]},endSilhouette:{front:curves[1],rear:curves[2]}};
    const before=canvasPaths(p,tool),changed=(i:number)=>JSON.stringify(curves[i])!==JSON.stringify(before[i]?.curve);
    const side=curves.length>1&&!changed(0)&&changed(2)?curves[2]:curves[0];
    return {...p,designBezier:{...p.designBezier,[tool.line]:side},...(curves.length>1?{endBezier:{...p.endBezier,rear:{...p.endBezier?.rear,[tool.line]:curves[1]},front:{...p.endBezier?.front,[tool.line]:curves[3]}}}:{} )};
  }
  if(tool.kind==='character'){const id=p.characterLines.find(l=>l.id===tool.character)?.id??p.characterLines[0]?.id;return {...p,characterLines:p.characterLines.map(l=>l.id===id?{...l,bezier:curves[0]}:l)};}
  // Perfis vizinhos compartilham os nós de fronteira, evitando rasgos na superfície.
  const before=canvasPaths(p,tool);
  for(let i=0;i<curves.length-1;i++){
    const a=curves[i].knots.at(-1)!,b=curves[i+1].knots[0],oldA=before[i].curve.knots.at(-1)!,oldB=before[i+1].curve.knots[0];
    const ca=a.value.some((v,j)=>v!==oldA.value[j])||(a.axial?.value??0)!==(oldA.axial?.value??0),cb=b.value.some((v,j)=>v!==oldB.value[j])||(b.axial?.value??0)!==(oldB.axial?.value??0);
    const sync=(target:typeof a,source:typeof a,curve:BezierCurve)=>{
      const d=source.value.map((v,j)=>v-target.value[j]),dx=(source.axial?.value??0)-(target.axial?.value??0);
      for(const key of ['value','incoming','outgoing'] as const)target[key]=[target[key][0]+d[0],target[key][1]+d[1]];
      if(Math.abs(dx)>1e-8){target.axial??={value:0,incoming:0,outgoing:0};for(const key of ['value','incoming','outgoing'] as const)target.axial[key]+=dx;curve.basis='physical';}
    };
    if(ca&&!cb)sync(b,a,curves[i+1]);else if(cb&&!ca)sync(a,b,curves[i]);
  }
  curves[0].knots[0].value[1]=0;
  return {...p,sections:p.sections.map(s=>s.id===tool.section?{...s,profileBezier:curves}:s)};
}
export interface CanvasSelection {path:number;knot:number}
function windowShift(p:Project,q:Vec2,delta:Point3):Vec2{
  const w=p.sideWindows!,span=(w.followCabin?p.layout.cabinEnd-p.layout.cabinStart:w.end-w.start)*p.length,du=delta[0]/span,old=windowSurfacePoint(p,q),at=windowSurfacePoint(p,[q[0]+du,q[1]]),hi=windowSurfacePoint(p,[q[0]+du,q[1]+.0001]),slope=(hi[1]-at[1])/.0001;
  return [du,Math.abs(slope)>1?(old[1]+delta[1]-at[1])/slope:0];
}
function closeWindowCurve(curve:BezierCurve,index:number){
  const first=curve.knots[0],last=curve.knots.at(-1)!;
  if(index===0){last.value=[...first.value];last.outgoing=[...first.outgoing];last.incoming=[...first.incoming];}
  else if(index===curve.knots.length-1){first.value=[...last.value];first.incoming=[...last.incoming];first.outgoing=[...last.outgoing];}
}
function moveCanvasPointsRaw(p:Project,tool:CanvasTool,selection:CanvasSelection[],delta:Point3):Project{
  if(delta.every(value=>Math.abs(value)<1e-8))return p;
  if(tool.kind==='wheel')return moveWheelControls(p,tool,selection,delta);
  if(tool.kind==='window'){
    const paths=canvasPaths(p,tool),curves=paths.map(path=>structuredClone(path.curve)),done=new Set<string>();
    for(const hit of selection){const path=paths[hit.path],curve=curves[hit.path],index=hit.knot===curve.knots.length-1?0:hit.knot,key=`${path.window!.pane}:${index}`;if(done.has(key))continue;done.add(key);const k=curve.knots[index],shift=windowShift(p,k.value,delta);for(const field of ['value','incoming','outgoing'] as const)k[field]=[k[field][0]+shift[0],k[field][1]+shift[1]];closeWindowCurve(curve,index);}
    return putCanvasCurves(p,tool,curves);
  }
  if(tool.kind==='profile'&&(p.endCaps||p.endBezier||p.endSilhouette)){
    const section=p.sections.find(s=>s.id===tool.section);
    if(section&&(section.t===0||section.t===1)&&selection.some(hit=>hit.path===0&&hit.knot===0)){
      const other=selection.filter(hit=>hit.path!==0||hit.knot!==0),next=other.length?moveCanvasPointsRaw(p,tool,other,delta):p;
      const linked={...tool,kind:'design' as const,line:'roof-edge' as const},path=section.t===0?3:1,curve=canvasPaths(next,linked)[path].curve;
      return moveCanvasPointsRaw(next,linked,[{path,knot:(curve.knots.length-1)/2}],[delta[0],delta[1],0]);
    }
  }
  if(tool.kind==='design'&&tool.line==='roof-center'&&(p.endCaps||p.endBezier||p.endSilhouette)){
    const length=canvasPaths(p,tool)[0].curve.knots.length;
    const ends=selection.filter(hit=>hit.path===0&&(hit.knot===0||hit.knot===length-1)),inside=selection.filter(hit=>hit.path!==0||hit.knot!==0&&hit.knot!==length-1);
    if(ends.length){
      let next=inside.length?moveCanvasPointsRaw(p,tool,inside,delta):p;
      const linked={...tool,line:'roof-edge' as const};
      for(const hit of ends){const path=hit.knot===0?3:1,curve=canvasPaths(next,linked)[path].curve;next=moveCanvasPointsRaw(next,linked,[{path,knot:(curve.knots.length-1)/2}],[delta[0],delta[1],0]);}
      return next;
    }
  }
  const paths=canvasPaths(p,tool),curves=paths.map(path=>structuredClone(path.curve));
  // Um único delta para toda a seleção mantém suas relações e não cruza os vizinhos.
  let du=delta[0]/(p.length*((paths[0]?.range[1]??1)-(paths[0]?.range[0]??0)));
  if(!paths[0]?.profile)for(const hit of selection){const k=curves[hit.path]?.knots[hit.knot];if(!k||paths[hit.path].end)continue;if(hit.knot===0||hit.knot===curves[hit.path].knots.length-1)continue;du=Math.max(du,.005-k.u);du=Math.min(du,.995-k.u);
    const previous=curves[hit.path].knots[hit.knot-1],next=curves[hit.path].knots[hit.knot+1];
    if(hit.knot===1||!selection.some(s=>s.path===hit.path&&s.knot===hit.knot-1))du=Math.max(du,previous.u+.005-k.u);
    if(hit.knot===curves[hit.path].knots.length-2||!selection.some(s=>s.path===hit.path&&s.knot===hit.knot+1))du=Math.min(du,next.u-.005-k.u);
  }
  for(const hit of selection){const path=paths[hit.path],k=curves[hit.path]?.knots[hit.knot];if(!path||!k)continue;const old=path.point(k.u);
    if(path.meridian){for(const field of ['value','incoming','outgoing'] as const)k[field]=[clamp(k[field][0]+delta[0]*(path.end==='front'?-1:1),-900,900),clamp(k[field][1]+delta[1],-900,900)];continue;}
    if(path.end){
      if(hit.knot===0||hit.knot===path.curve.knots.length-1){
        const sideKnot=path.end==='front'?0:curves[0].knots.length-1;
        if(!selection.some(s=>!paths[s.path].end&&s.knot===sideKnot)){
          const anchor=curves[0].knots[sideKnot],sign=hit.knot===0?1:-1;
          if(hit.knot===0||!selection.some(s=>s.path===hit.path&&s.knot===0)){
            for(const field of ['value','incoming','outgoing'] as const)anchor[field]=[clamp(anchor[field][0]+delta[1],-900,900),clamp(anchor[field][1]+delta[2]*sign,-900,900)];
            moveJunctionX(curves[0],sideKnot,delta[0]);
          }
        }
      }else if(!selection.some(s=>s.path===hit.path&&s.knot<hit.knot&&s.knot===path.curve.knots.length-1-hit.knot)){
        const width=Math.abs(path.arcBase!(0)[2]),nextU=hit.knot===(path.curve.knots.length-1)/2?.5:clamp(k.u-delta[2]/Math.max(1,2*width),path.curve.knots[hit.knot-1].u+.005,path.curve.knots[hit.knot+1].u-.005);
        const a=path.arcBase!(k.u),b=path.arcBase!(nextU),dx=(a[0]+delta[0]-b[0])*(path.end==='front'?-1:1);
        for(const field of ['value','incoming','outgoing'] as const)k[field]=[clamp(k[field][0]+dx,-900,900),clamp(k[field][1]+delta[1],-900,900)];
        if(k.incomingU!==undefined)k.incomingU=clamp(k.incomingU+nextU-k.u,path.curve.knots[hit.knot-1].u,nextU);
        if(k.outgoingU!==undefined)k.outgoingU=clamp(k.outgoingU+nextU-k.u,nextU,path.curve.knots[hit.knot+1].u);
        k.u=nextU;mirrorEndKnot(curves[hit.path],hit.knot);
      }
      continue;
    }
    let u=k.u;if(!path.profile&&hit.knot>0&&hit.knot<path.curve.knots.length-1)u+=du;
    if(tool.kind==='design'&&!path.profile&&(hit.knot===0||hit.knot===path.curve.knots.length-1))moveJunctionX(curves[hit.path],hit.knot,delta[0]);
    if(path.profile&&Math.abs(delta[0])>1e-8)moveJunctionX(curves[hit.path],hit.knot,delta[0]);
    const at=path.point(u),gain=path.gain(u),shift:Vec2=path.profile?[delta[1],delta[2]]:tool.parameter==='width'&&['envelope','transition'].includes(tool.kind)?[delta[2]/gain[0],0]:[(old[1]+delta[1]-at[1])/gain[0],gain[1]?delta[2]/gain[1]:0];
    if(path.curve.basis==='physical'&&path.basePoint){const b=path.basePoint(u);shift[0]=old[1]+delta[1]-b[1]-k.value[0];shift[1]=path.gain(u)[1]?(old[2]+delta[2]-b[2])/path.gain(u)[1]-k.value[1]:0;}
    const axis=path.axis;
    if(u!==k.u){const t=evaluateBezier(path.curve,u);if(path.curve.basis!=='physical')shift[0]+=t[axis]-k.value[axis];if(k.incomingU!==undefined)k.incomingU+=u-k.u;if(k.outgoingU!==undefined)k.outgoingU+=u-k.u;k.u=u;}
    for(const key of ['value','incoming','outgoing'] as const){if(axis===1)k[key][1]=clamp(k[key][1]+shift[0],-900,900);else{k[key][0]=clamp(k[key][0]+shift[0],-900,900);k[key][1]=clamp(k[key][1]+shift[1],-900,900);}}
  }
  // Alças longitudinais permanecem no intervalo de seu segmento depois de mover nós.
  for(const curve of curves)curve.knots.forEach((k,i)=>{if(k.incomingU!==undefined)k.incomingU=clamp(k.incomingU,curve.knots[i-1]?.u??k.u,k.u);if(k.outgoingU!==undefined)k.outgoingU=clamp(k.outgoingU,k.u,curve.knots[i+1]?.u??k.u);});
  // A autoria da silhueta define o perfil final, sem somar novamente a
  // curvatura do preset entre os controles. Arquivos intocados mantêm sua leitura.
  if(tool.kind==='design'&&tool.line==='roof-center')curves[0].basis='physical';
  const result=putCanvasCurves(p,tool,curves);
  if(tool.kind==='design'&&tool.line!=='roof-center'&&Math.abs(delta[1])>1e-8){
    // Mover uma junção não deve transladar os nós internos do arco que
    // usam sua altura como base. Rebasear os offsets preserva esses nós;
    // os nós também selecionados recebem apenas uma vez o delta do gesto.
    const side=result.designBezier?.[tool.line];
    if(side)for(const end of ['front','rear'] as const){
      const knot=end==='front'?0:side.knots.length-1,shift=side.knots[knot].value[0]-paths[0].curve.knots[knot].value[0],cap=result.endBezier?.[end]?.[tool.line];
      if(!cap||Math.abs(shift)<1e-8)continue;
      for(const k of cap.knots.slice(1,-1))for(const field of ['value','incoming','outgoing'] as const)k[field][1]-=shift;
      for(const index of [0,cap.knots.length-1]){const neighborIndex=index===0?1:index-1;if(selection.some(hit=>hit.path===(end==='front'?3:1)&&hit.knot===neighborIndex))continue;const k=cap.knots[index],neighbor=cap.knots[neighborIndex],field=index===0?'outgoing':'incoming';k[field][1]=clamp(k[field][1],Math.min(k.value[1],neighbor.value[1]),Math.max(k.value[1],neighbor.value[1]));}
    }
  }
  return result;
}
// O braço parte da tangente da forma-base, sem seguir sua curvatura.
// Assim, o controle fica fora da curva e o arraste usa a mesma posição desenhada.
function handleBase(path:CanvasPath,index:number,u:number):Point3{
  const anchor=path.curve.knots[index].u;
  const base=(t:number):Point3=>{
    const point=path.point(t),value=evaluateBezier(path.curve,t),gain=path.gain(t);
    if(path.axis===1)return [point[0],point[1],point[2]-value[1]*gain[0]];
    return [point[0],point[1]-value[0]*gain[0],point[2]-value[1]*gain[1]];
  };
  const lo=Math.max(0,anchor-1e-5),hi=Math.min(1,anchor+1e-5),a=base(lo),b=base(hi),center=base(anchor);
  return center.map((v,i)=>v+(b[i]-a[i])/(hi-lo)*(u-anchor)) as Point3;
}
function mirrorEndKnot(curve:BezierCurve,index:number,side:'incoming'|'outgoing'='outgoing'){
  const k=curve.knots[index],other=curve.knots[curve.knots.length-1-index];
  if(k===other){if(k.axial){k.axial.value=0;k.axial[side==='incoming'?'outgoing':'incoming']=-k.axial[side];}k.u=.5;const opposite=side==='incoming'?'outgoing':'incoming';k[opposite]=[...k[side]];const key=side==='incoming'?'incomingU':'outgoingU',oppositeKey=side==='incoming'?'outgoingU':'incomingU';if(k[key]!==undefined)k[oppositeKey]=1-k[key]!;return;}
  if(k.axial)other.axial={value:-k.axial.value,incoming:-k.axial.outgoing,outgoing:-k.axial.incoming};
  other.u=1-k.u;other.value=[...k.value];other.incoming=[...k.outgoing];other.outgoing=[...k.incoming];
  if(k.incomingU!==undefined)other.outgoingU=1-k.incomingU;else delete other.outgoingU;
  if(k.outgoingU!==undefined)other.incomingU=1-k.outgoingU;else delete other.incomingU;
}
function endHandleBase(path:CanvasPath,index:number,u:number):Point3{
  const anchor=path.curve.knots[index].u,lo=Math.max(0,anchor-1e-5),hi=Math.min(1,anchor+1e-5),a=path.arcBase!(lo),b=path.arcBase!(hi),center=path.arcBase!(anchor);
  return center.map((v,i)=>v+(b[i]-a[i])/(hi-lo)*(u-anchor)) as Point3;
}
export function canvasHandlePoint(p:Project,path:CanvasPath,index:number,side:'incoming'|'outgoing'):Point3{
  if(path.wheel){const k=path.curve.knots[index];return path.wheel.map(controlU(path.curve,index,side),k[side]);}
  if(path.window)return windowSurfacePoint(p,path.curve.knots[index][side],path.window.side);
  const k=path.curve.knots[index],neighbor=path.curve.knots[index+(side==='incoming'?-1:1)];if(!neighbor)return path.point(k.u);
  if(path.basePoint)return physicalControl(path.curve,index,side,path.basePoint,path.end?[0,1]:[1,2],path.end?[path.end==='front'?-1:1,1]:[1,path.mirrored?-1:path.gain(0)[1]===0?0:1]);
  const u=k[side==='incoming'?'incomingU':'outgoingU']??k.u+(neighbor.u-k.u)/3,position=path.point(u),curveValue=evaluateBezier(path.curve,u),gain=path.gain(u);
  if(path.end){const base=endHandleBase(path,index,u);return [base[0]+(path.end==='front'?-1:1)*k[side][0],base[1]+k[side][1],base[2]];}
  if(path.profile)return [position[0],position[1]+k[side][0]-curveValue[0],position[2]+k[side][1]-curveValue[1]];
  const base=handleBase(path,index,u);
  if(path.axis===1)return [base[0],base[1],base[2]+k[side][1]*gain[0]];
  return [base[0],base[1]+k[side][0]*gain[0],base[2]+k[side][1]*gain[1]];
}
function moveCanvasHandleRaw(p:Project,tool:CanvasTool,hit:CanvasSelection,side:'incoming'|'outgoing',delta:Point3,free:boolean,retract=false):Project{
  if(!retract&&delta.every(value=>Math.abs(value)<1e-8))return p;
  if(tool.kind==='wheel')return moveWheelControls(p,tool,[hit],delta,side,free,retract);
  const paths=canvasPaths(p,tool),path=paths[hit.path],curves=paths.map(path=>structuredClone(path.curve)),k=curves[hit.path].knots[hit.knot],original=canvasHandlePoint(p,path,hit.knot,side);
  const key=side==='incoming'?'incomingU':'outgoingU',other=side==='incoming'?'outgoing':'incoming',otherKey=side==='incoming'?'outgoingU':'incomingU';
  if(path.window){
    if(retract)k[side]=[...k.value];else{const shift=windowShift(p,k[side],delta);k[side]=[k[side][0]+shift[0],k[side][1]+shift[1]];if(!free){const dx=k[side][0]-k.value[0],dy=k[side][1]-k.value[1],length=Math.hypot(k[other][0]-k.value[0],k[other][1]-k.value[1]),distance=Math.hypot(dx,dy)||1;k[other]=[k.value[0]-dx*length/distance,k.value[1]-dy*length/distance];}}
    closeWindowCurve(curves[hit.path],hit.knot);return putCanvasCurves(p,tool,curves);
  }
  if(path.meridian){
    const sign=path.end==='front'?-1:1;
    if(retract){k[side]=[...k.value];k[key]=k.u;}
    else{k[side]=[clamp(k[side][0]+delta[0]*sign,-1000,1000),clamp(k[side][1]+delta[1],-1000,1000)];
      if(!free&&path.curve.knots[hit.knot+(side==='incoming'?1:-1)]){const center=path.point(k.u),active=canvasHandlePoint(p,{...path,curve:curves[hit.path]},hit.knot,side),opposite=canvasHandlePoint(p,path,hit.knot,other),length=Math.hypot(...opposite.map((v,j)=>v-center[j])),distance=Math.hypot(...active.map((v,j)=>v-center[j]))||1,base=baseControl(path.basePoint!,k.u,controlU(curves[hit.path],hit.knot,other));k[other]=[(center[0]-(active[0]-center[0])*length/distance-base[0])*sign,center[1]-(active[1]-center[1])*length/distance-base[1]];}
    }return putCanvasCurves(p,tool,curves);
  }
  if(path.basePoint){
    const curve=curves[hit.path],axes:[number,number]=path.end?[0,1]:[1,2],gain:Vec2=path.end?[path.end==='front'?-1:1,1]:[1,path.mirrored?-1:path.gain(0)[1]===0?0:1],axial=[0,1,2].find(axis=>!axes.includes(axis))!;
    curve.basis='physical';
    const store=(field:'incoming'|'outgoing',target:Point3)=>{
      const i=hit.knot,n=curve.knots[i+(field==='incoming'?-1:1)];if(!n)return;
      const initial=controlU(path.curve,i,field),origin=baseControl(path.basePoint!,k.u,initial),center=path.basePoint!(k.u),slope=Math.abs(initial-k.u)>1e-8?(origin[axial]-center[axial])/(initial-k.u):0;
      const u=path.profile||Math.abs(slope)<1e-8?initial:clamp(k.u+(target[axial]-center[axial]-(k.axial?.[field]??0))/slope,Math.min(k.u,n.u),Math.max(k.u,n.u)),b=baseControl(path.basePoint!,k.u,u);
      k[field]=[(target[axes[0]]-b[axes[0]])/gain[0],gain[1]?(target[axes[1]]-b[axes[1]])/gain[1]:0].map(v=>clamp(v,-1000,1000)) as Vec2;
      if(!path.profile)k[field==='incoming'?'incomingU':'outgoingU']=u;
      k.axial??={value:0,incoming:0,outgoing:0};
      k.axial[field]=clamp(target[axial]-b[axial],-1000,1000);
    };
    if(retract){k[side]=[...k.value];k[key]=k.u;k.axial??={value:0,incoming:0,outgoing:0};k.axial[side]=k.axial.value;}
    else{
      const target=original.map((v,i)=>v+delta[i]) as Point3;store(side,target);
      if(!free&&path.curve.knots[hit.knot+(side==='incoming'?1:-1)]){
        const center=path.point(k.u),oldOther=canvasHandlePoint(p,path,hit.knot,other),active=physicalControl(curve,hit.knot,side,path.basePoint,axes,gain),length=Math.hypot(...oldOther.map((v,i)=>v-center[i])),distance=Math.hypot(...active.map((v,i)=>v-center[i]))||1;
        store(other,active.map((v,i)=>center[i]-(v-center[i])*length/distance) as Point3);
      }
    }
    if(path.end){if(!free&&hit.knot===(curve.knots.length-1)/2)k[side]=[...k.value];mirrorEndKnot(curve,hit.knot,side);}
    return putCanvasCurves(p,tool,curves);
  }

  if(retract){k[side]=[...k.value];k[key]=k.u;if(path.end)mirrorEndKnot(curves[hit.path],hit.knot,side);return putCanvasCurves(p,tool,curves);}
  const neighbor=path.curve.knots[hit.knot+(side==='incoming'?-1:1)];if(!neighbor)return p;
  const initialU=k[key]??k.u+(neighbor.u-k.u)/3;
  if(path.end){
    const width=Math.abs(path.arcBase!(0)[2]),u=clamp(initialU-delta[2]/Math.max(1,2*width),Math.min(k.u,neighbor.u),Math.max(k.u,neighbor.u));
    const base=endHandleBase(path,hit.knot,u),sign=path.end==='front'?-1:1;
    k[key]=u;k[side]=[clamp((original[0]+delta[0]-base[0])*sign,-1000,1000),clamp(original[1]+delta[1]-base[1],-1000,1000)];
    if(!free){const opposite=path.curve.knots[hit.knot+(side==='incoming'?1:-1)];if(opposite){
      const center=path.point(k.u),oldOther=canvasHandlePoint(p,path,hit.knot,other),active:Point3=[base[0]+sign*k[side][0],base[1]+k[side][1],base[2]],length=Math.hypot(...oldOther.map((v,i)=>v-center[i])),distance=Math.hypot(...active.map((v,i)=>v-center[i]))||1;
      const target=active.map((v,i)=>center[i]-(v-center[i])*length/distance) as Point3;
      const ou=clamp((path.arcBase!(0)[2]-target[2])/Math.max(1,2*width),Math.min(k.u,opposite.u),Math.max(k.u,opposite.u)),ob=endHandleBase(path,hit.knot,ou);
      k[otherKey]=ou;k[other]=[clamp((target[0]-ob[0])*sign,-1000,1000),clamp(target[1]-ob[1],-1000,1000)];
    }}
    if(!free&&hit.knot===(path.curve.knots.length-1)/2)k[side]=[...k.value];
    mirrorEndKnot(curves[hit.path],hit.knot,side);return putCanvasCurves(p,tool,curves);
  }

  const u=path.profile?initialU:clamp(initialU+delta[0]/(p.length*(path.range[1]-path.range[0])),Math.min(k.u,neighbor.u),Math.max(k.u,neighbor.u));
  if(!path.profile)k[key]=u;
  const basePoint=path.profile?path.point(u):handleBase(path,hit.knot,u),baseValue=path.profile?evaluateBezier(path.curve,u):[0,0],activeGain=path.gain(u);
  if(path.profile)k[side]=[k[side][0]+delta[1],k[side][1]+delta[2]];
  else if(path.axis===1)k[side][1]=baseValue[1]+(original[2]+delta[2]-basePoint[2])/Math.max(.05,activeGain[0]);
  else{k[side][0]=baseValue[0]+(original[1]+delta[1]-basePoint[1])/Math.max(.05,activeGain[0]);if(activeGain[1])k[side][1]=baseValue[1]+(original[2]+delta[2]-basePoint[2])/activeGain[1];}
  if(!free){const previous=path.curve.knots[hit.knot+(side==='incoming'?1:-1)];if(previous){
    const active=original.map((v,j)=>v+delta[j]) as Point3,center=path.point(k.u),oldOther=canvasHandlePoint(p,path,hit.knot,other),length=Math.hypot(...oldOther.map((v,j)=>v-center[j])),distance=Math.hypot(...active.map((v,j)=>v-center[j]))||1;
    const mirrored=active.map((v,j)=>center[j]-(v-center[j])*length/distance) as Point3;
    const otherU=path.profile?k.u+(previous.u-k.u)/3:clamp((mirrored[0]/p.length+.5-path.range[0])/(path.range[1]-path.range[0]),Math.min(k.u,previous.u),Math.max(k.u,previous.u));
    if(!path.profile)k[otherKey]=otherU;
    const b=path.profile?path.point(otherU):handleBase(path,hit.knot,otherU),v=path.profile?evaluateBezier(path.curve,otherU):[0,0],g=path.gain(otherU);
    if(path.profile)k[other]=[v[0]+mirrored[1]-b[1],v[1]+mirrored[2]-b[2]];
    else if(path.axis===1)k[other][1]=v[1]+(mirrored[2]-b[2])/Math.max(.05,g[0]);
    else {k[other][0]=v[0]+(mirrored[1]-b[1])/Math.max(.05,g[0]);if(g[1])k[other][1]=v[1]+(mirrored[2]-b[2])/g[1];}
  }}
  for(const field of ['incoming','outgoing'] as const)k[field]=k[field].map(v=>clamp(v,-1000,1000)) as Vec2;
  return putCanvasCurves(p,tool,curves);
}
export function densityProject(p:Project,tool:CanvasTool,density:number):Project{return putCanvasCurves(p,tool,canvasPaths(p,tool).map(path=>path.basePoint&&!path.meridian?resizePhysical(path.curve,density,path.basePoint,path.end?[0,1]:[1,2],path.end?[path.end==='front'?-1:1,1]:[1,path.mirrored?-1:path.gain(0)[1]===0?0:1]):resizeBezier(path.curve,density)));}

function constrainWindowEdit(p:Project,edit:(fraction:number)=>Project){
  // O desenho altera apenas a abertura; não é necessário recalcular as
  // restrições dos perfis da carroceria durante cada movimento do cursor.
  const valid=(q:Project)=>{try{parseSideWindows(q.sideWindows);windowOutlines(q,q.sideWindows!);return true;}catch{return false;}};
  const full=edit(1);if(valid(full))return {project:full,limited:false};
  let lo=0,hi=1,best=p;for(let i=0;i<10;i++){const mid=(lo+hi)/2,next=edit(mid);if(valid(next)){best=next;lo=mid;}else hi=mid;}return {project:best,limited:true};
}
export function editCanvasPoints(p:Project,tool:CanvasTool,selection:CanvasSelection[],delta:Point3){
  if(tool.kind==='wheel')return constrainWheelEdit(p,f=>moveCanvasPointsRaw(p,tool,selection,delta.map(v=>v*f) as Point3));
  if(tool.kind==='window')return constrainWindowEdit(p,f=>moveCanvasPointsRaw(p,tool,selection,delta.map(v=>v*f) as Point3));
  return constrainEdit(p,f=>moveCanvasPointsRaw(p,tool,selection,delta.map(v=>v*f) as Point3));
}
export function moveCanvasPoints(p:Project,tool:CanvasTool,selection:CanvasSelection[],delta:Point3):Project{return editCanvasPoints(p,tool,selection,delta).project;}
export function editCanvasHandle(p:Project,tool:CanvasTool,hit:CanvasSelection,side:'incoming'|'outgoing',delta:Point3,free:boolean,retract=false){
  if(tool.kind==='wheel')return constrainWheelEdit(p,f=>moveCanvasHandleRaw(p,tool,hit,side,delta.map(v=>v*f) as Point3,free,retract));
  if(tool.kind==='window')return constrainWindowEdit(p,f=>moveCanvasHandleRaw(p,tool,hit,side,delta.map(v=>v*f) as Point3,free,retract));
  const armPenalty=(project:Project)=>{
    const path=canvasPaths(project,tool)[hit.path],k=path.curve.knots[hit.knot],center=path.point(k.u);let score=0;
    for(const field of ['incoming','outgoing'] as const){const other=path.curve.knots[hit.knot+(field==='incoming'?-1:1)];if(!other)continue;
      const neighbor=path.point(other.u),handle=canvasHandlePoint(project,path,hit.knot,field),limit=Math.max(300,Math.hypot(...neighbor.map((v,i)=>v-center[i]))*1.75+80);
      score+=Math.max(0,Math.hypot(...handle.map((v,i)=>v-center[i]))-limit)**2;
    }return score;
  };
  return constrainEdit(p,f=>moveCanvasHandleRaw(p,tool,hit,side,delta.map(v=>v*f) as Point3,free,retract),armPenalty);
}
export function moveCanvasHandle(p:Project,tool:CanvasTool,hit:CanvasSelection,side:'incoming'|'outgoing',delta:Point3,free:boolean,retract=false):Project{return editCanvasHandle(p,tool,hit,side,delta,free,retract).project;}

function moveWheelControls(p:Project,tool:CanvasTool,selection:CanvasSelection[],delta:Point3,side?:'incoming'|'outgoing',free=false,retract=false):Project{
  const paths=canvasPaths(p,tool);if(!paths.length)return p;
  const curves=paths.map(path=>structuredClone(path.curve));
  for(const hit of selection){
    const path=paths[hit.path],curve=curves[hit.path],k=curve.knots[hit.knot],control=path.wheel!;
    const pin=hit.knot===0||hit.knot===curve.knots.length-1;
    if(!side&&pin)continue;
    const field=side??'value',u=side?controlU(path.curve,hit.knot,side):k.u;
    const target=retract?{u:k.u,value:[...k.value] as Vec2}:control.shift(u,k[field],delta);
    const oldU=k.u,previous=curve.knots[hit.knot-1]?.u??0,next=curve.knots[hit.knot+1]?.u??1;
    if(side){
      const key=side==='incoming'?'incomingU':'outgoingU',other=side==='incoming'?'outgoing':'incoming',otherKey=side==='incoming'?'outgoingU':'incomingU';
      k[key]=clamp(target.u,side==='incoming'?previous:k.u,side==='incoming'?k.u:next);k[side]=target.value;
      if(!free&&!retract&&curve.knots[hit.knot+(side==='incoming'?1:-1)]){
        const center=path.point(oldU),active=control.map(k[key]!,k[side]),opposite=canvasHandlePoint(p,path,hit.knot,other),length=Math.hypot(...opposite.map((v,j)=>v-center[j])),distance=Math.hypot(...active.map((v,j)=>v-center[j]))||1;
        const movement=center.map((v,j)=>v-(active[j]-v)*length/distance-opposite[j]) as Point3;
        const aligned=control.shift(controlU(path.curve,hit.knot,other),k[other],movement);k[otherKey]=clamp(aligned.u,other==='incoming'?previous:k.u,other==='incoming'?k.u:next);k[other]=aligned.value;
      }
    }else{
      k.u=clamp(target.u,previous+.005,next-.005);const du=k.u-oldU,change=target.value.map((v,j)=>v-k.value[j]);
      for(const key of ['value','incoming','outgoing'] as const)k[key]=k[key].map((v,j)=>v+change[j]) as Vec2;
      if(k.incomingU!==undefined)k.incomingU+=du;if(k.outgoingU!==undefined)k.outgoingU+=du;
    }
  }
  for(const curve of curves)curve.knots.forEach((k,i)=>{if(k.incomingU!==undefined)k.incomingU=clamp(k.incomingU,curve.knots[i-1]?.u??k.u,k.u);if(k.outgoingU!==undefined)k.outgoingU=clamp(k.outgoingU,k.u,curve.knots[i+1]?.u??k.u);});
  return putCanvasCurves(p,tool,curves);
}
function constrainWheelEdit(p:Project,edit:(fraction:number)=>Project){
  const valid=(q:Project)=>{try{parseWheelDesign(wheelDesign(q,'front'));parseWheelDesign(wheelDesign(q,'rear'));return wheelArchIssues(q).length===0;}catch{return false;}};
  const full=edit(1);if(valid(full))return {project:full,limited:false};
  let lo=0,hi=1,best=p;for(let i=0;i<8;i++){const mid=(lo+hi)/2,q=edit(mid);if(valid(q)){best=q;lo=mid;}else hi=mid;}return {project:best,limited:true};
}
