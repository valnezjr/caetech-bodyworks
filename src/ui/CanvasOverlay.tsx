import {useOverlayGeometry} from './useOverlayGeometry.ts';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {canvasHandlePoint,canvasPaths,moveCanvasHandle,editCanvasHandle,editCanvasPoints} from '../core/canvas-edit.ts';
import type {CanvasSelection,CanvasTool,Point3} from '../core/canvas-edit.ts';
import type {Project} from '../core/project.ts';
import type {BodyScene} from './scene.ts';
import {withGeometryCache} from '../core/geometry-cache.ts';
import {canvasPlanes,planeAxes,projectToCanvasPlane} from '../core/canvas-planes.ts';
import type {CanvasPlane} from '../core/canvas-planes.ts';
import type {View} from './scene.ts';
interface Props {curveSpace:'line'|'view';onPlaneView:(view:View)=>void;guided:boolean;project:Project;tool:CanvasTool;scene:BodyScene;bezier:boolean;handleScope:'point'|'line';free:boolean;onProject:(p:Project)=>void;begin:()=>void;end:()=>void;cancel:()=>void;onSelected:(selection:CanvasSelection[])=>void;onBezier:()=>void}
export function CanvasOverlay(props:Props){
  const [selection,setSelection]=useState<CanvasSelection[]>([]),[status,setStatus]=useState('Selecione pontos sobre a linha');
  const [reserved,setReserved]=useState<{left:number;right:number;top:number;bottom:number}[]>([]);
  const [selectedPlane,setSelectedPlane]=useState<CanvasPlane>(()=>props.tool.kind==='profile'?'YZ':props.tool.parameter==='width'&&['envelope','transition'].includes(props.tool.kind)?'XZ':'XY'),[dragging,setDragging]=useState(false);
  const paths=useMemo(()=>canvasPaths(props.project,props.tool),[props.project,props.tool]);
  const {data:drawing,builds:drawingBuilds,generation:drawingGeneration}=useOverlayGeometry(()=>paths.map(path=>({planes:canvasPlanes(path),samples:Array.from({length:dragging?65:129},(_,i)=>path.point(i/(dragging?64:128))),knots:path.curve.knots.map((k,i)=>({point:path.point(k.u),gain:path.gain(k.u),planes:canvasPlanes(path,i),handles:props.bezier?{incoming:canvasHandlePoint(props.project,path,i,'incoming'),outgoing:canvasHandlePoint(props.project,path,i,'outgoing')}:null}))})),[paths,props.bezier,dragging]);
  const callbacks=useRef(props);callbacks.current=props;
  const drag=useRef<{project:Project;tool:CanvasTool;selection:CanvasSelection[];primary:CanvasSelection;side?:'incoming'|'outgoing';handleOffset?:{x:number;y:number};plane?:CanvasPlane;map:(x:number,y:number)=>Point3|null;pointer:number;x:number;y:number;alt:boolean;ctrl:boolean;shift:boolean;axis?:0|1|2;startX:number;startY:number;origin:Point3;lockedAxis?:0|1|2;axisMap?:((x:number,y:number)=>Point3|null)}|null>(null);
  const contains=(items:CanvasSelection[],hit:CanvasSelection)=>items.some(item=>item.path===hit.path&&item.knot===hit.knot);
  function select(items:CanvasSelection[]){setSelection(items);props.onSelected(items);}
  const pending=useRef(0);
  const lastLimited=useRef(false);
  function apply(){withGeometryCache(()=>applyGeometry());}
  function applyGeometry(){
    const d=drag.current;if(!d)return;
    if(d.axis===undefined&&((!d.side&&callbacks.current.guided)||d.shift)){
      const dx=d.x-d.startX,dy=d.y-d.startY;
      if(d.lockedAxis===undefined){
        if(Math.hypot(dx,dy)<4)return;
        const path=canvasPaths(d.project,d.tool)[d.primary.path],k=path.curve.knots[d.primary.knot],origin=callbacks.current.scene.projectWorld(d.origin);
        let best=-1;
        for(const axis of [0,1,2] as const){
          if(d.plane&&!planeAxes[d.plane].includes(axis))continue;
          if(!d.side&&!path.end&&!path.profile&&!path.joinedEndpoints&&axis===0&&(d.primary.knot===0||d.primary.knot===path.curve.knots.length-1)||!d.side&&path.end&&axis===2&&(path.meridian||d.primary.knot===(path.curve.knots.length-1)/2))continue;
          const width=['envelope','transition'].includes(d.tool.kind)&&d.tool.parameter==='width';
          if(width&&axis!==2||!path.end&&!width&&axis===2&&path.gain(k.u)[1]===0)continue;
          const end=[...d.origin] as Point3;end[axis]+=240;const target=callbacks.current.scene.projectWorld(end),vx=target.x-origin.x,vy=target.y-origin.y,length=Math.hypot(vx,vy);
          if(length<12)continue;
          const score=Math.abs(dx*vx+dy*vy)/length;
          if(score>best){best=score;d.lockedAxis=axis;}
        }
        if(d.lockedAxis!==undefined)d.axisMap=callbacks.current.scene.startCanvasDrag(d.origin,d.startX,d.startY,d.lockedAxis,path.profile)??undefined;
      }
    }
    const guided=d.axis===undefined&&((!d.side&&callbacks.current.guided)||d.shift);
    const value=(guided?(d.axisMap??d.map):d.map)(d.x,d.y);if(!value)return;
    const ids=d.ctrl&&!d.side?[d.primary]:d.selection;
    const result=d.side?editCanvasHandle(d.project,d.tool,d.primary,d.side,value,d.alt||callbacks.current.free):editCanvasPoints(d.project,d.tool,ids,value);
    lastLimited.current=result.limited;callbacks.current.onProject(result.project);
    const axis=d.axis??(guided?d.lockedAxis:undefined),label=(axis===undefined?(d.side?(d.alt||callbacks.current.free?'Alça independente':'Alça alinhada'):'Arraste no plano da vista'):['Comprimento (X)','Altura (Y)','Largura (Z)'][axis])+(d.plane?` · plano ${d.plane}`:' · livre 3D');
    setStatus(result.limited?`Limite da forma · ${label}`:label);
  }
  function stop(commit:boolean){if(pending.current){cancelAnimationFrame(pending.current);pending.current=0;}if(!drag.current)return;drag.current=null;setDragging(false);props.scene.controls.enabled=true;if(commit)callbacks.current.end();else callbacks.current.cancel();setStatus(commit&&lastLimited.current?'Limite da forma atingido · reduza o movimento ou escolha outro eixo':'Seleção pronta · arraste ou use o gizmo');}
  useEffect(()=>{
    const move=(e:PointerEvent)=>{const d=drag.current;if(!d||d.pointer!==e.pointerId)return;d.x=e.clientX;d.y=e.clientY;d.alt=e.altKey;d.ctrl=e.ctrlKey||e.metaKey;d.shift=e.shiftKey;if(!pending.current)pending.current=requestAnimationFrame(()=>{pending.current=0;apply();});};
    const up=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId){move(e);if(pending.current){cancelAnimationFrame(pending.current);pending.current=0;}apply();stop(true);}};
    const cancel=()=>stop(false);
    const key=(e:KeyboardEvent)=>{const d=drag.current;if(!d)return;if(e.key==='Escape'){e.preventDefault();stop(false);return;}if(['Alt','Shift','Control','Meta'].includes(e.key)){e.preventDefault();d.alt=e.altKey;d.ctrl=e.ctrlKey||e.metaKey;d.shift=e.shiftKey;apply();}};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);window.addEventListener('blur',cancel);
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);window.removeEventListener('blur',cancel);if(pending.current)cancelAnimationFrame(pending.current);if(drag.current){drag.current=null;callbacks.current.scene.controls.enabled=true;callbacks.current.cancel();}};
  },[]);
  function start(e:ReactPointerEvent,hit:CanvasSelection,side?:'incoming'|'outgoing',axis?:0|1|2,handlePlane?:CanvasPlane,handleOffset?:{x:number;y:number}){
    if(e.button!==0)return;e.preventDefault();e.stopPropagation();
    let ids=selection;
    if(!side&&axis===undefined){ids=e.shiftKey?(contains(ids,hit)?ids.filter(item=>!contains([item],hit)):[...ids,hit]):[hit];select(ids);if(!contains(ids,hit))return;}
    else if(!contains(ids,hit)){ids=[hit];select(ids);}
    if(side&&(e.ctrlKey||e.metaKey)){props.begin();props.onProject(moveCanvasHandle(props.project,props.tool,hit,side,[0,0,0],true,true));props.end();return;}
    const primary=paths[hit.path],point=side?canvasHandlePoint(props.project,primary,hit.knot,side):primary.point(primary.curve.knots[hit.knot].u);
    const planes=drawing[hit.path].knots[hit.knot].planes;let plane=props.curveSpace==='line'?handlePlane??(planes.includes(selectedPlane)?selectedPlane:planes[0]):undefined;
    const anchor=primary.point(primary.curve.knots[hit.knot].u),display=side&&plane?projectToCanvasPlane(point,anchor,plane):point;
    let map=props.scene.startCanvasDrag(display,e.clientX,e.clientY,axis,false,plane);if(!map&&!side&&axis===undefined&&primary.joinedEndpoints&&planes.includes('YZ'))for(const candidate of planes){if(candidate===plane)continue;map=props.scene.startCanvasDrag(display,e.clientX,e.clientY,axis,false,candidate);if(map){plane=candidate;setSelectedPlane(candidate);break;}}if(!map){setStatus(`Plano ${plane??'da vista'} visto de perfil · use o botão do plano para orientar a câmera`);return;}
    if(handlePlane)setSelectedPlane(handlePlane);
    // O último ponto clicado passa a ser a origem do gizmo, sem perder a seleção.
    ids=[...ids.filter(item=>!contains([item],hit)),hit];select(ids);
    props.begin();setDragging(true);props.scene.controls.enabled=false;lastLimited.current=false;
    drag.current={project:props.project,tool:props.tool,selection:ids,primary:hit,side,handleOffset,plane,map,pointer:e.pointerId,x:e.clientX,y:e.clientY,alt:e.altKey,ctrl:e.ctrlKey||e.metaKey,shift:false,axis,startX:e.clientX,startY:e.clientY,origin:point};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  const topology=paths.map(path=>`${path.id}:${path.curve.knots.length}`).join('|');
  useEffect(()=>{setSelection(items=>items.filter(item=>paths[item.path]?.curve.knots[item.knot]));},[topology]);
  const allSelection=paths.flatMap((path,p)=>path.curve.knots.flatMap((_,knot)=>(path.closed&&knot===path.curve.knots.length-1||path.end&&!path.meridian&&(knot===0||knot===path.curve.knots.length-1))?[]:[{path:p,knot}]));
  const primary=selection.at(-1),origin=primary?drawing[primary.path]?.knots[primary.knot]?.point??null:null;
  const project=(point:Point3)=>props.scene.projectWorld(point);
  const activePath=primary&&paths[primary.path]?paths[primary.path]:paths[0],planes=(primary?drawing[primary.path]?.knots[primary.knot]?.planes:drawing[0]?.planes)??[],activePlane=(planes.includes(selectedPlane)?selectedPlane:planes[0]);
  const planeColor=(plane:CanvasPlane)=>plane==='XY'?'#a8f0c2':plane==='XZ'?'#c49bff':'#e6b5ff';
  const activeDrawing=drawing[primary?.path??0],planeOrigin=origin??activeDrawing?.samples[Math.floor(activeDrawing.samples.length/2)];
  const planePolygon=planeOrigin&&activePlane?([-1,1] as const).flatMap((a,i)=>(i===0?[-1,1]:[1,-1]).map(b=>{const q=[...planeOrigin] as Point3,axes=planeAxes[activePlane];q[axes[0]]+=a*240;q[axes[1]]+=b*240;const s=project(q);return `${s.x},${s.y}`;})).join(' '):'';
  const width=props.scene.host.clientWidth,height=props.scene.host.clientHeight;
  useLayoutEffect(()=>{
    const root=props.scene.host.parentElement,frame=props.scene.host.getBoundingClientRect();
    const areas=[...(root?.querySelectorAll('.model-navigation,.model-targets,.canvas-authoring-actions,.canvas-plane-actions,.canvas-authoring-title,.stage-label,.stage-hint')??[])].map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0).map(r=>({left:r.left-frame.left-18,right:r.right-frame.left+18,top:r.top-frame.top-18,bottom:r.bottom-frame.top+18}));
    setReserved(old=>JSON.stringify(old)===JSON.stringify(areas)?old:areas);
  },[width,height,props.tool,props.bezier,props.curveSpace,selection,status,activePlane]);
  const underPanel=(x:number,y:number)=>reserved.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom);
  const anchorScreens=drawing.flatMap(path=>path.knots.map(k=>project(k.point)));
  const blockedControls=[...anchorScreens],axisControls:{x:number;y:number}[]=[],placedHandles:{x:number;y:number}[]=[];
  if(props.bezier)paths.forEach((path,p)=>path.curve.knots.forEach((k,knot)=>{
    const world=drawing[p].knots[knot].point;if(props.handleScope!=='line'&&(!origin||Math.hypot(...origin.map((v,i)=>v-world[i]))>1e-5))return;
    if(props.curveSpace==='line'&&!drawing[p].planes.includes(activePlane))return;
    const anchor=project(world);
    for(const side of ['incoming','outgoing'] as const){if(side==='incoming'&&knot===0||side==='outgoing'&&knot===path.curve.knots.length-1)continue;
      const value=drawing[p].knots[knot].handles![side],h=project(props.curveSpace==='line'?projectToCanvasPlane(value,world,activePlane):value),dx=h.x-anchor.x,dy=h.y-anchor.y,len=Math.hypot(dx,dy),angle=len>2?Math.atan2(dy,dx):side==='incoming'?Math.PI:0;
      blockedControls.push({x:len<44?anchor.x+Math.cos(angle)*44:h.x,y:len<44?anchor.y+Math.sin(angle)*44:h.y,visible:true});
    }
  }));
  // Duas tangentes por âncora, cada uma projetada nos dois planos.
  // A junção reúne os trechos conectados sem duplicar seus controles.
  const handleTargets=new Map<string,'incoming'|'outgoing'>(),groups=new Map<string,{p:number;knot:number}[]>();
  paths.forEach((path,p)=>path.curve.knots.forEach((_,knot)=>{
    const world=drawing[p].knots[knot].point;
    if(props.handleScope!=='line'&&(!origin||Math.hypot(...origin.map((v,i)=>v-world[i]))>1e-5))return;
    const key=world.map(v=>v.toFixed(5)).join(',');groups.set(key,[...(groups.get(key)??[]),{p,knot}]);
  }));
  groups.forEach(group=>{
    const preferred=group.find(h=>h.p===primary?.path&&h.knot===primary.knot)??group[0];
    const available=(h:{p:number;knot:number},side:'incoming'|'outgoing')=>side==='incoming'?h.knot>0:h.knot<paths[h.p].curve.knots.length-1;
    for(const side of ['incoming','outgoing'] as const){
      if(available(preferred,side))handleTargets.set(`${preferred.p}:${preferred.knot}:${side}`,side);
      else {
        const connected=group.find(h=>h!==preferred);
        if(!connected)continue;
        const connectedSide=available(connected,side)?side:side==='incoming'?'outgoing':'incoming';
        if(available(connected,connectedSide))handleTargets.set(`${connected.p}:${connected.knot}:${connectedSide}`,side);
      }
    }
  });
  const renderKnots=(layer:'points'|'handles')=><>
      {paths.map((path,p)=>({path,p})).sort((a,b)=>Number(!!b.path.end)-Number(!!a.path.end)).map(({path,p})=>{return <g key={path.id}>
        {path.curve.knots.map((k,knot)=>{const hit={path:p,knot},world=drawing[p].knots[knot].point,point=project(world),shared=primary&&paths[primary.path]?.curve.knots[primary.knot]?Math.hypot(...origin!.map((v,i)=>v-world[i]))<1e-5:false,chosen=contains(selection,hit)||shared,duplicate=path.mirrored&&drawing[path.window?paths.findIndex(p=>p.window?.pane===path.window!.pane&&p.window.side===1):0].knots.some(k=>{const other=project(k.point);return Math.hypot(other.x-point.x,other.y-point.y)<8;});if(!point.visible)return null;return <g key={knot}>
          {layer==='handles'&&props.bezier&&(props.handleScope==='line'||shared)&&(['incoming','outgoing'] as const).flatMap(side=>{
            const logicalSide=handleTargets.get(`${p}:${knot}:${side}`);if(!logicalSide)return [];
            const actual=drawing[p].knots[knot].handles![side],pairs=props.curveSpace==='line'?(path.end&&shared&&(knot===0||knot===path.curve.knots.length-1)?['XY' as const,'XZ' as const]:drawing[p].planes.slice(0,2)):[undefined];
            const screens=pairs.map(plane=>project(plane?projectToCanvasPlane(actual,world,plane):actual));
            return pairs.map((plane,index)=>{
              const h=screens[index],vx=h.x-point.x,vy=h.y-point.y,length=Math.hypot(vx,vy),angle=length>2?Math.atan2(vy,vx):side==='incoming'?Math.PI:0;
              const held=drag.current?.side===side&&drag.current?.primary.path===p&&drag.current?.primary.knot===knot&&drag.current?.plane===plane?drag.current.handleOffset:undefined;
              const baseOffset={x:length<60?Math.cos(angle)*60-vx:0,y:length<60?Math.sin(angle)*60-vy:0};
              let offset=held??baseOffset;
              if(!held)for(const displacement of [0,40,-40,80,-80,120,-120,160,-160,200,-200]){
                const x=h.x+baseOffset.x-Math.sin(angle)*displacement,y=h.y+baseOffset.y+Math.cos(angle)*displacement;
                if(x>18&&x<props.scene.host.clientWidth-18&&y>18&&y<props.scene.host.clientHeight-18&&!underPanel(x,y)&&![...anchorScreens,...axisControls,...placedHandles].some(q=>Math.hypot(q.x-x,q.y-y)<44)){offset={x:x-h.x,y:y-h.y};break;}
              }
              const x=h.x+offset.x,y=h.y+offset.y,color=index===0?'#a8f0c2':'#c49bff',id=index===0?`canvas-handle-${p}-${knot}-${side}`:`canvas-handle-depth-${p}-${knot}-${side}`,title=`Alça ${logicalSide==='incoming'?'de entrada':'de saída'} · ${plane??'3D'} · Alt libera · Ctrl retrai`;
              placedHandles.push({x,y});
              return <g key={`${side}-${plane}`} className="canvas-handle-control">
                <line x1={point.x} y1={point.y} x2={h.x} y2={h.y} stroke="#10171d" strokeWidth="7" pointerEvents="none"/>
                <line x1={point.x} y1={point.y} x2={h.x} y2={h.y} stroke={color} strokeWidth="3.5" pointerEvents="none"/>
                {Math.hypot(offset.x,offset.y)>1&&<><line x1={h.x} y1={h.y} x2={x} y2={y} stroke={color} strokeWidth="1.5" strokeDasharray="3 4" pointerEvents="none"/><circle cx={h.x} cy={h.y} r="2.5" fill={color} pointerEvents="none"/></>}
                <circle cx={x} cy={y} r="18" fill="#10171d" fillOpacity=".8" stroke="#ffffff" strokeOpacity=".8" strokeWidth="1.5" pointerEvents="none"/>
                {index===0?<circle cx={x} cy={y} r="11" fill={color} stroke="#10171d" strokeWidth="3" className="canvas-control-glyph" pointerEvents="none"/>:<rect x={x-11} y={y-11} width="22" height="22" rx="3" fill={color} stroke="#10171d" strokeWidth="3" className="canvas-control-glyph" pointerEvents="none"/>}
                <circle cx={x} cy={y} r="20" fill="transparent" className="canvas-hit canvas-control-target" data-testid={id} data-plane={plane??'view'} data-world-x={h.x} data-world-y={h.y} role="button" aria-label={title} onPointerDown={e=>start(e,hit,side,undefined,plane,offset)}><title>{title}</title></circle>
                {props.handleScope==='point'&&<text x={x+(side==='incoming'?-23:23)} y={y-20} textAnchor={side==='incoming'?'end':'start'} fill={color} className="canvas-control-label">{logicalSide==='incoming'?'Entrada':'Saída'} · {plane??'3D'}</text>}
              </g>;
            });
          })}
          {layer==='points'&&!duplicate&&!(path.closed&&knot===path.curve.knots.length-1)&&!(path.end&&!path.meridian&&(knot===0||knot===path.curve.knots.length-1))&&<g className="canvas-anchor-control">{chosen&&<circle cx={point.x} cy={point.y} r="16" fill="#ffc66e" fillOpacity=".2" pointerEvents="none"/>}<circle cx={point.x} cy={point.y} r={chosen?10:7} fill={chosen?'#fff':'#ffc66e'} stroke="#10171d" strokeWidth="3" pointerEvents="none" className="canvas-control-glyph"/><circle cx={point.x} cy={point.y} r={chosen?15:11} fill="transparent" className="canvas-hit canvas-control-target" data-testid={`canvas-point-${p}-${knot}`} role="button" aria-label={`Ponto ${knot+1} · ${path.label}`} onPointerDown={e=>start(e,hit)} onDoubleClick={e=>{e.stopPropagation();props.onBezier();select([hit]);}}><title>Arraste para mover este ponto · Shift seleciona vários</title></circle></g>}
        </g>;})}
      </g>;})}
  </>;
  return <div className="canvas-authoring" data-curve-builds={drawingBuilds} data-geometry-generation={drawingGeneration} aria-label="Edição de curvas no canvas">
    <div className="canvas-authoring-title"><strong>{paths[0]?.label??'Selecione uma linha'}</strong><span>{status} · {selection.length} ponto(s)</span></div>
    <svg className="canvas-authoring-svg" aria-label="Linhas e gizmo de edição">
      {origin&&props.curveSpace==='line'&&activePlane&&<polygon data-testid="canvas-edit-plane" data-plane={activePlane} points={planePolygon} fill={planeColor(activePlane)} fillOpacity=".055" stroke={planeColor(activePlane)} strokeOpacity=".45" strokeDasharray="5 5" pointerEvents="none"/>}
      <defs><marker id="canvas-arrow" markerUnits="userSpaceOnUse" markerWidth="28" markerHeight="28" refX="22" refY="14" orient="auto"><path d="M4 3 L23 14 L4 25 Z" fill="context-stroke" stroke="#10171d" strokeWidth="2.5" strokeLinejoin="round"/></marker></defs>
      {paths.map((path,p)=>{const samples=drawing[p].samples.map(project),line=samples.map(point=>`${point.x},${point.y}`).join(' ');return <g key={path.id}>
        <polyline points={line} fill="none" stroke="#ffc66e" strokeWidth="3"/>
        <polyline points={line} fill="none" stroke="transparent" strokeWidth="16" className="canvas-hit" onPointerDown={e=>{e.preventDefault();e.stopPropagation();select(props.tool.kind==='design'?allSelection:path.curve.knots.map((_,knot)=>({path:p,knot})));}}><title>Selecionar linha inteira</title></polyline>
      </g>;})}
      {/* As junções laterais ficam acima dos pontos internos dos arcos: em vista
          lateral eles podem se projetar no mesmo lugar e capturar o clique. */}
      {origin&&primary&&<g className="canvas-gizmo">{([0,1,2] as const).map(axis=>{const path=paths[primary.path];if(path.end&&axis===2&&(path.meridian||primary.knot===(path.curve.knots.length-1)/2))return null;if(!path.profile&&axis===2&&drawing[primary.path].knots[primary.knot].gain[1]===0&&!(props.tool.parameter==='width'&&['envelope','transition'].includes(props.tool.kind))||axis===1&&props.tool.parameter==='width'&&['envelope','transition'].includes(props.tool.kind))return null;const a=project(origin),end=[...origin] as Point3;end[axis]+=240;let b=project(end);const projectedLength=Math.hypot(b.x-a.x,b.y-a.y);if(projectedLength<12)return null;
        const ux=(b.x-a.x)/projectedLength,uy=(b.y-a.y)/projectedLength;
        const length=[72,96,120,144,176,208,36].find(size=>{const x=a.x+ux*(size-10),y=a.y+uy*(size-10);return x>20&&x<props.scene.host.clientWidth-20&&y>180&&y<props.scene.host.clientHeight-100&&!underPanel(x,y)&&!blockedControls.some(q=>Math.hypot(q.x-x,q.y-y)<32);})??36;
        b={x:a.x+ux*length,y:a.y+uy*length,visible:true};const startX=a.x+ux*(length-20),startY=a.y+uy*(length-20);const target={x:(startX+b.x)/2,y:(startY+b.y)/2};blockedControls.push({...target,visible:true});axisControls.push(target);return <g key={axis} className="canvas-axis-control"><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#10171d" strokeWidth="10" pointerEvents="none"/><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ffffff" strokeWidth="6" pointerEvents="none"/><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={['#ff7777','#9bea9f','#77bfff'][axis]} strokeWidth="4" markerEnd="url(#canvas-arrow)"/><line x1={startX} y1={startY} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="28" className="canvas-hit" data-testid={`canvas-axis-${axis}`} onPointerDown={e=>start(e,primary,undefined,axis)}/><text x={b.x+13} y={b.y-13} fill={['#ff7777','#9bea9f','#77bfff'][axis]} fontSize="12">{['X','Y','Z'][axis]}</text></g>;})}</g>}
      {renderKnots('points')}
      {renderKnots('handles')}

    </svg>
    <div className="canvas-plane-actions" role="group" aria-label="Plano da curva">{props.curveSpace==='line'&&<span data-testid="canvas-plane-description">{activePlane==='XY'?'Comprimento X + altura Y · largura fixa':activePlane==='XZ'?'Comprimento X + largura Z · altura fixa':'Altura Y + largura Z · comprimento fixo'}</span>}{props.curveSpace==='line'?planes.map(plane=><button key={plane} aria-pressed={activePlane===plane} style={{color:planeColor(plane)}} onClick={()=>{stop(true);setSelectedPlane(plane);props.onPlaneView(plane==='XY'?'side':plane==='XZ'?'top':'front');setStatus(`Plano ${plane} · ${plane==='XY'?'comprimento e altura; largura fixa':plane==='XZ'?'comprimento e largura; altura fixa':'altura e largura; comprimento fixo'}`);}}>Plano {plane}</button>):<span>Livre na vista · 3D</span>}</div>
    <div className="canvas-authoring-actions"><button onClick={()=>select(allSelection)}>Selecionar linha</button><button onClick={()=>select([])}>Limpar</button><span>Shift: seleção · Ctrl: ponto isolado · Alt: alça livre · Esc: cancelar</span></div>
  </div>;
}
