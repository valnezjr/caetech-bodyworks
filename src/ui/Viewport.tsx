import { useEffect, useRef, useState } from 'react';
import { BodyScene } from './scene.ts';
import type { View, MaterialMode } from './scene.ts';
import type { Project } from '../core/project.ts';
import type { MeshData } from '../core/geometry.ts';

interface Props { project:Project; mesh:MeshData; selected:string; mode:MaterialMode; view:View; sections:boolean; wheels:boolean; onSelect:(id:string)=>void }
export function Viewport(props:Props) {
  const host=useRef<HTMLDivElement>(null),scene=useRef<BodyScene | null>(null),select=useRef(props.onSelect);
  const [error,setError]=useState('');
  select.current=props.onSelect;
  useEffect(()=>{
    try { scene.current=new BodyScene(host.current!,id=>select.current(id)); }
    catch(error) { setError(`Não foi possível iniciar a viewport 3D: ${error instanceof Error?error.message:String(error)}`); }
    return ()=>{ scene.current?.dispose(); scene.current=null; };
  },[]);
  useEffect(()=>{
    scene.current?.update(props.project,props.mesh,props.selected,props.mode,props.sections,props.wheels);
  },[props.project,props.mesh,props.selected,props.mode,props.sections,props.wheels]);
  useEffect(()=>{ scene.current?.setView(props.view); },[props.view]);
  return <div className="viewport" ref={host} data-testid="viewport">{error && <div className="viewport-error" role="alert">{error}<p>Você ainda pode editar os parâmetros e salvar o projeto.</p></div>}</div>;
}
