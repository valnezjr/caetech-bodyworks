import {assemblyBaseId,assemblyDimensions} from '../core/assembly-model.ts';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {edgePoint,moduleBounds,resizeBodyModule} from '../core/modular-body.ts';
import type {ModularBody,Point3} from '../core/modular-body.ts';
import type {Project} from '../core/project.ts';
import type {BodyScene} from './scene.ts';
interface Props {scene:BodyScene;project:Project;selected:string;onProject:(p:Project)=>void;begin:()=>void;end:()=>void;cancel:()=>void}
export function ModularOverlay({scene,project,selected,onProject,begin,end,cancel}:Props){
 const [warning,setWarning]=useState('');
 const apply=(operation:()=>ModularBody)=>{try{const modularBody=operation(),c=modularBody.assembly;onProject({...project,modularBody,...(c?{length:c.length,wheelbase:c.wheelbase,frontOverhang:(c.length-c.wheelbase)/2,floor:c.clearance}:{})});setWarning('');}catch{setWarning('Limite da forma: tente outro valor ou ajuste os pontos no painel.');}};
 const body=project.modularBody!,module=body.modules.find(m=>m.id===selected)??body.modules[0];
 const dimensions=assemblyDimensions(body,module.id);
 const size=dimensions??moduleBounds(body,module.id).size;
 const limits=body.assembly?(module.id===assemblyBaseId?[[2500,6500],[450,950],[1200,2400]]:[[1000,Math.min(4000,body.assembly.length*.85)],[10,1000],[700,body.assembly.width-160]]):[[10,5000],[10,5000],[10,5000]];
 const bounds=useMemo(()=>moduleBounds(body,module.id),[body,module.id]);
 const samples=useMemo(()=>{
  if(body.assembly&&module.id===assemblyBaseId)return [];
  const uses=new Map<string,number>();for(const p of body.patches.filter(p=>p.module===module.id))for(const e of [p.u0,p.u1,p.v0,p.v1])uses.set(e,(uses.get(e)??0)+1);
  return body.edges.filter(e=>uses.get(e.id)===1).map(e=>Array.from({length:17},(_,i)=>edgePoint(body,e.id,i/16)));
 },[body,module.id]);
 const drag=useRef<{body:ModularBody;axis:0|1|2;size:number;map:(x:number,y:number)=>Point3|null;pointer:number}|null>(null);
 const callbacks=useRef({end,cancel});callbacks.current={end,cancel};
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&drag.current){drag.current=null;scene.controls.enabled=true;callbacks.current.cancel();}};window.addEventListener('keydown',escape);return()=>{window.removeEventListener('keydown',escape);if(drag.current){scene.controls.enabled=true;callbacks.current.cancel();}};},[scene]);
 const world=(p:Point3,side=1):Point3=>[p[0]+module.offset[0],p[1]+module.offset[1],(p[2]+module.offset[2])*side];
 const path=(points:Point3[],side:number)=>points.map((p,i)=>{const s=scene.projectWorld(world(p,side));return `${i?'L':'M'}${s.x},${s.y}`;}).join(' ');
 function start(e:ReactPointerEvent<SVGCircleElement>,axis:0|1|2,point:Point3){
  if(e.button!==0)return;const map=scene.startCanvasDrag(point,e.clientX,e.clientY,axis);if(!map)return;
  e.preventDefault();e.stopPropagation();begin();scene.controls.enabled=false;
  drag.current={body,axis,size:size[axis],map,pointer:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function finish(cancelled=false){if(!drag.current)return;drag.current=null;scene.controls.enabled=true;if(cancelled)cancel();else end();}
 const placedLabels:{left:number;right:number;top:number;bottom:number}[]=[];
 const names=['Comprimento','Altura',body.assembly?'Largura':'Largura da metade'];
 return <svg className="modular-overlay" width="100%" height="100%" aria-label="Contorno e dimensões do módulo selecionado">
  {warning&&<text x="16" y="36" role="status" className="modular-dimension">{warning}</text>}
  {(body.mirror?[1,-1]:[1]).flatMap(side=>samples.map((points,i)=><path key={`${side}-${i}`} d={path(points,side)} className="modular-outline"/>))}
  {([0,1,2] as const).map(axis=>{
   if(bounds.size[axis]<1||body.assembly&&![assemblyBaseId,'cabin'].includes(module.id))return null;
   const p=bounds.min.map((v,k)=>k===axis?bounds.max[k]:(v+bounds.max[k])/2) as Point3,point=world(p),anchor=scene.projectWorld(point),screen={...anchor,x:anchor.x+35+axis*12,y:anchor.y+(axis-1)*45};
   if(!screen.visible)return null;
   const label=`${body.assembly?names[axis]:['X','Y','Z'][axis]} · ${Math.round(size[axis])} mm`,labelLeft=screen.x+14+label.length*7>scene.host.clientWidth-16;
   const textX=screen.x+(labelLeft?-14:14),left=labelLeft?textX-label.length*7:textX,right=left+label.length*7;let labelY=screen.y-12;
   while(placedLabels.some(b=>left<b.right+8&&right>b.left-8&&labelY-12<b.bottom+4&&labelY+3>b.top-4))labelY-=20;
   placedLabels.push({left,right,top:labelY-12,bottom:labelY+3});
   return <g key={axis}><line x1={anchor.x} y1={anchor.y} x2={screen.x} y2={screen.y} className="modular-outline"/><circle role="slider" tabIndex={0} aria-label={body.assembly?`Arrastar ${names[axis].toLowerCase()} ${module.id==='cabin'?'da cabine':'do carro'}`:`Arrastar ${names[axis]} do módulo`} aria-valuemin={limits[axis][0]} aria-valuemax={limits[axis][1]} aria-valuenow={Math.round(size[axis])} cx={screen.x} cy={screen.y} r="9" className="modular-handle" data-module-axis={axis}
    onPointerDown={e=>start(e,axis,point)} onPointerMove={e=>{const d=drag.current;if(!d||d.pointer!==e.pointerId)return;const delta=d.map(e.clientX,e.clientY);if(delta){const value=Math.max(limits[d.axis][0],Math.min(limits[d.axis][1],d.size+delta[d.axis]*(body.assembly&&d.axis!==1?2:1)));apply(()=>resizeBodyModule(d.body,module.id,d.axis,value));}}}
    onPointerUp={()=>finish()} onPointerCancel={()=>finish(true)} onLostPointerCapture={()=>finish()}
    onKeyDown={e=>{if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key)){e.preventDefault();begin();apply(()=>resizeBodyModule(body,module.id,axis,Math.max(limits[axis][0],Math.min(limits[axis][1],size[axis]+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?50:10)))));end();}}}><title>{names[axis]} · arraste ou use as setas do teclado</title></circle>
    <text x={textX} y={labelY} textAnchor={labelLeft?'end':'start'} className="modular-dimension">{label}</text></g>;
  })}
 </svg>;
}
