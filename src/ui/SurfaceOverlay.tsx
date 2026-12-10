import {useOverlayGeometry} from './useOverlayGeometry.ts';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import type {Project} from '../core/project.ts';
import {parseProject} from '../core/project.ts';
import {surfacePoint,surfaceLoopCurve,loopPolygon} from '../core/surface-loops.ts';
import type {SurfacePoint} from '../core/surface-loops.ts';
import {evaluateBezier} from '../core/bezier.ts';
import type {BodyScene} from './scene.ts';
import type {SurfaceDraft} from './SurfaceTools.tsx';
interface Props {scene:BodyScene;project:Project;selected:string;draft:SurfaceDraft|null;onDraft:(draft:SurfaceDraft|null)=>void;onFinish:()=>void;onProject:(p:Project)=>void;begin:()=>void;end:()=>void;cancel:()=>void;onWarning:(warning:string)=>void}
export function SurfaceOverlay(props:Props){
 const [dragging,setDragging]=useState(false),callbacks=useRef(props);callbacks.current=props;
 const drag=useRef<{knot:number;project:Project;sign:number}|null>(null),loop=props.project.surfaceLoops?.find(l=>l.id===props.selected);
 const sign=(loop?.mirror||loop?.centerSymmetry)&&Math.sign(loop.contour.knots.find(k=>Math.abs(k.value[1])>.01)?.value[1]??0)!==(Math.sign(props.scene.camera.position.z)||1)?-1:1;
 useEffect(()=>{
  const canvas=props.scene.renderer.domElement;let start:{x:number;y:number}|null=null;
  const down=(e:PointerEvent)=>{if(!callbacks.current.draft||e.button!==0)return;start={x:e.clientX,y:e.clientY};e.preventDefault();e.stopImmediatePropagation();};
  const up=(e:PointerEvent)=>{const p=callbacks.current;if(!p.draft||e.button!==0||!start)return;e.preventDefault();e.stopImmediatePropagation();const first=start;start=null;if(Math.hypot(e.clientX-first.x,e.clientY-first.y)>6)return;
   const hit=p.scene.surfaceHit(e.clientX,e.clientY);if(!hit){p.onWarning('Clique na superfície externa da carroceria, fora das caixas internas e das tampas das extremidades.');return;}
   if(p.draft.points.length>=(p.draft.centerSymmetry?39:40)){p.onWarning('O contorno aceita até 40 pontos. Feche o desenho ou retire um ponto.');return;}
   if(p.draft.centerSymmetry){
    if(!p.draft.points.length||Math.abs(hit[1])<.12)hit[1]=0;
    const side=p.draft.points.find(q=>Math.abs(q[1])>.01)?.[1];if(side&&hit[1]*side<0){p.onWarning('Desenhe apenas um lado; a outra metade acompanha automaticamente.');return;}
   }
   p.onWarning('');p.onDraft({...p.draft,points:[...p.draft.points,hit]});
  };
  const move=(e:PointerEvent)=>{const d=drag.current,p=callbacks.current;if(!d)return;const hit=p.scene.surfaceHit(e.clientX,e.clientY);if(!hit)return;
   const old=d.project.surfaceLoops?.find(l=>l.id===p.selected);if(!old)return;const target:SurfacePoint=[hit[0],hit[1]*d.sign],origin=old.contour.knots[d.knot].value;
   if(old.centerSymmetry){if(d.knot===0||d.knot===old.contour.knots.length-2)target[1]=0;else target[1]=Math.abs(target[1])*Math.sign(old.contour.knots.find(k=>Math.abs(k.value[1])>.01)!.value[1]);}
   const delta=target.map((v,j)=>v-origin[j]);
   const contour=structuredClone(old.contour);for(const index of d.knot===0?[0,contour.knots.length-1]:[d.knot])for(const field of ['value','incoming','outgoing'] as const)contour.knots[index][field]=old.contour.knots[index][field].map((v,j)=>v+delta[j]) as SurfacePoint;
   try{p.onProject(parseProject({...d.project,surfaceLoops:d.project.surfaceLoops!.map(l=>l.id===old.id?{...l,contour}:l)}));p.onWarning('');}catch(e){p.onWarning(e instanceof Error?e.message:String(e));}
  };
  const stop=()=>{if(!drag.current)return;drag.current=null;setDragging(false);callbacks.current.scene.controls.enabled=true;callbacks.current.end();};
  const keys=(e:KeyboardEvent)=>{const p=callbacks.current;if((e.target as HTMLElement)?.closest('input,textarea,select'))return;if(e.key==='Escape'){if(drag.current){drag.current=null;setDragging(false);p.scene.controls.enabled=true;p.cancel();}else if(p.draft)p.onDraft(null);else return;e.preventDefault();}else if(p.draft&&e.key==='Enter'){e.preventDefault();p.onFinish();}else if(p.draft&&e.key==='Backspace'){e.preventDefault();p.onDraft({...p.draft,points:p.draft.points.slice(0,-1)});}};
  canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointerup',up,true);window.addEventListener('pointermove',move);window.addEventListener('pointerup',stop);window.addEventListener('keydown',keys);
  return()=>{canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointerup',up,true);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',stop);window.removeEventListener('keydown',keys);if(drag.current){callbacks.current.scene.controls.enabled=true;callbacks.current.cancel();drag.current=null;}};
 },[props.scene]);
 const {data:drawing,builds:geometryBuilds,generation}=useOverlayGeometry(()=>{
  const points=props.draft?.points??loop?.contour.knots.slice(0,-1).map(k=>k.value)??[],curve=loop?surfaceLoopCurve(loop):undefined,rounded=loop?.cornerRadii?loopPolygon(loop,props.project):null;
  const samples=props.draft?points:rounded?[...rounded,rounded[0]]:curve?Array.from({length:161},(_,i)=>evaluateBezier(curve,i/160)):[];
  const world=(uv:SurfacePoint[],side:number)=>uv.map(([u,v])=>surfacePoint(props.project,[u,v*side]));
  const normal={points:world(points,1),samples:world(samples,1)},opposite=loop&&(loop.mirror||loop.centerSymmetry)?{points:world(points,-1),samples:world(samples,-1)}:normal;
  return {normal,opposite,mirrorPreview:props.draft?.centerSymmetry?world(points,-1):[]};
 },[props.project,props.draft,loop]);
 const {points,samples}=sign<0?drawing.opposite:drawing.normal,mirroredDraft=drawing.mirrorPreview;
 const project=(point:[number,number,number])=>props.scene.projectWorld(point);
 const startDrag=(e:ReactPointerEvent,knot:number)=>{if(props.draft||!loop)return;e.preventDefault();e.stopPropagation();props.begin();drag.current={knot,project:props.project,sign};setDragging(true);props.scene.controls.enabled=false;};
 return <svg className="surface-overlay" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:4}} data-testid="surface-overlay" data-drawing={!!props.draft} data-geometry-builds={geometryBuilds} data-geometry-generation={generation}>
  <polyline points={samples.map(q=>{const v=project(q);return `${v.x},${v.y}`;}).join(' ')} fill="none" stroke="#ffc66e" strokeWidth="3"/>
  {!!mirroredDraft.length&&<polyline data-testid="surface-mirror-preview" points={mirroredDraft.map(q=>{const v=project(q);return `${v.x},${v.y}`;}).join(' ')} fill="none" stroke="#a8f0c2" strokeWidth="3"/>}
  {points.map((q,i)=>{const v=project(q);return <g key={i}><circle cx={v.x} cy={v.y} r="7" fill={i===0&&props.draft?'#a8f0c2':'#ffc66e'} stroke="#10171d" strokeWidth="2"/><text x={v.x+10} y={v.y-10} fill="#ffc66e" stroke="#10171d" strokeWidth="2" paintOrder="stroke" fontSize="12">{i+1}</text><circle data-testid={`surface-point-${i}`} role="button" aria-label={i===0&&props.draft?'Fechar contorno no primeiro ponto':`Ponto ${i+1} do contorno`} cx={v.x} cy={v.y} r="14" fill="transparent" style={{pointerEvents:'all',cursor:dragging?'grabbing':'pointer'}} onPointerDown={e=>{if(props.draft){e.stopPropagation();e.preventDefault();if(i===0&&points.length>=3)props.onFinish();}else startDrag(e,i);}}/></g>;})}
 </svg>;
}
