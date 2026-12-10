import {buildModularMesh} from '../core/modular-mesh.ts';
import type {ModularBody} from '../core/modular-body.ts';
import {ModularOverlay} from './ModularOverlay.tsx';
import {flushSync} from 'react-dom';
import {SurfaceOverlay} from './SurfaceOverlay.tsx';
import type {SurfaceDraft} from './SurfaceTools.tsx';
import {useLayoutEffect,useReducer,useRef,useState,useMemo} from 'react';
import {CanvasOverlay} from './CanvasOverlay.tsx';
import {BodyScene} from './scene.ts';
import type {View,MaterialMode} from './scene.ts';
import type {CanvasTool} from '../core/canvas-edit.ts';
import type {Project,Section,ProfilePointId} from '../core/project.ts';
import type {MeshData} from '../core/geometry.ts';
interface Props {fitToken:number;modularPreview:ModularBody|null;selectedModule:string;onModuleSelect:(id:string)=>void;surfaceSelected:string;surfaceDraft:SurfaceDraft|null;surfaceEditing:boolean;onSurfaceDraft:(draft:SurfaceDraft|null)=>void;onSurfaceFinish:()=>void;onSurfaceWarning:(message:string)=>void;hidden?:boolean;interactive:boolean;geometryBackend:string;curveSpace:'line'|'view';onPlaneView:(view:View)=>void;guidedDrag:boolean;onCameraInteraction:()=>void;canvasTool:CanvasTool;bezier:boolean;onBezier:()=>void;handleScope:'point'|'line';freeHandles:boolean;onProject:(p:Project)=>void;project:Project;meshProject:Project;mesh:MeshData;selected:string;mode:MaterialMode;view:View;sections:boolean;wheels:boolean;guides:boolean;activeLine:ProfilePointId;editing:boolean;onSelect:(id:string)=>void;onEdit:(id:string,change:Partial<Section>)=>void;onBegin:()=>void;onEnd:()=>void;onCancel:()=>void}
export function Viewport(props:Props){
  const fittedToken=useRef(0);
  const host=useRef<HTMLDivElement>(null),scene=useRef<BodyScene|null>(null),callbacks=useRef(props);
  const [,refreshProjection]=useReducer((n:number)=>n+1,0),[error,setError]=useState('');callbacks.current=props;
  useLayoutEffect(()=>{
    try{scene.current=new BodyScene(host.current!,id=>callbacks.current.onSelect(id),()=>flushSync(()=>refreshProjection()),()=>callbacks.current.onCameraInteraction());scene.current.setEditing(false);scene.current.onModuleSelect=id=>callbacks.current.onModuleSelect(id);}
    catch(error){setError(error instanceof Error?error.message:String(error));}
    return()=>{scene.current?.dispose();scene.current=null;};
  },[]);
  useLayoutEffect(()=>{scene.current?.update(props.meshProject,props.mesh,props.selected,props.mode,props.sections,props.wheels,props.guides,props.activeLine,props.interactive);},[props.meshProject,props.mesh,props.selected,props.mode,props.sections,props.wheels,props.guides,props.activeLine,props.interactive]);
  useLayoutEffect(()=>{scene.current?.setModulePreview(props.project.modularBody&&props.modularPreview?buildModularMesh(props.modularPreview,6):null);},[props.modularPreview,!!props.project.modularBody]);
  useLayoutEffect(()=>{if(props.fitToken!==fittedToken.current&&props.meshProject===props.project){scene.current?.fitModel();fittedToken.current=props.fitToken;}},[props.fitToken,props.meshProject,props.project]);
  useLayoutEffect(()=>{scene.current?.setView(props.view);},[props.view]);
  const windowSide=Math.sign(scene.current?.camera.position.z??-1)||-1;
  const tool=useMemo(()=>props.canvasTool.kind==='window'?{...props.canvasTool,windowSide}:props.canvasTool.kind==='wheel'?{...props.canvasTool,wheelSide:windowSide as 1|-1}:props.canvasTool,[props.canvasTool,windowSide]),key=tool.kind==='wheel'?`wheel-${tool.wheelAxle}-${tool.wheelMode}-${tool.wheelSection}-${windowSide}`:tool.kind==='window'?`window-${windowSide}`:tool.kind==='profile'?`${tool.kind}-${props.selected}`:tool.kind==='envelope'?`${tool.kind}-${tool.volume}-${tool.parameter}`:tool.kind==='transition'?`${tool.kind}-${tool.parameter}`:tool.kind==='character'?`${tool.kind}-${tool.character}`:`${tool.kind}-${tool.line}`;
  return <div className="viewport" style={props.hidden?{visibility:'hidden'}:undefined} ref={host} data-testid="viewport" data-geometry-backend={props.geometryBackend} data-mesh-current={props.meshProject===props.project} data-separate-parts={props.mesh.parts?.length??0}>
    {scene.current&&props.project.modularBody&&<ModularOverlay scene={scene.current} project={props.project} selected={props.selectedModule} onProject={props.onProject} begin={props.onBegin} end={props.onEnd} cancel={props.onCancel}/>}
    {error&&<div className="viewport-error" role="alert">Não foi possível iniciar o canvas: {error}</div>}
    {scene.current&&props.surfaceEditing&&(props.surfaceDraft||props.surfaceSelected)&&<SurfaceOverlay scene={scene.current} project={props.project} selected={props.surfaceSelected} draft={props.surfaceDraft} onDraft={props.onSurfaceDraft} onFinish={props.onSurfaceFinish} onProject={props.onProject} begin={props.onBegin} end={props.onEnd} cancel={props.onCancel} onWarning={props.onSurfaceWarning}/>}
    {scene.current&&props.editing&&!props.surfaceDraft&&!(props.surfaceEditing&&props.surfaceSelected)&&<CanvasOverlay key={key} curveSpace={props.curveSpace} onPlaneView={props.onPlaneView} scene={scene.current} project={props.project} tool={tool} bezier={props.bezier} handleScope={props.handleScope} free={props.freeHandles} guided={props.guidedDrag} onProject={props.onProject} begin={props.onBegin} end={props.onEnd} cancel={props.onCancel} onSelected={()=>{}} onBezier={props.onBezier}/>}
  </div>;
}
