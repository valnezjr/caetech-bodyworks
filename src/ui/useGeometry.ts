import {useEffect,useRef,useState} from 'react';
import MeshWorker from '../core/mesh-worker.ts?worker&inline';
import {buildMesh} from '../core/geometry.ts';
import {createProject} from '../core/project.ts';
import type {MeshData} from '../core/geometry.ts';
import type {Project} from '../core/project.ts';
interface Result {project:Project;mesh:MeshData;archIssues:string[];issues:string[];interactive:boolean;hasMesh:boolean;failedProject:Project|null;error:string}
function bootstrap():Result{
  const project=createProject();project.wheelArches.enabled=false;
  return {project,mesh:buildMesh(project,1),archIssues:[],issues:[],interactive:false,hasMesh:false,failedProject:null,error:''};
}
export function useGeometry(project:Project,interactiveEditing=false){
  const [result,setResult]=useState<Result>(bootstrap),[backend,setBackend]=useState('worker');
  const latest=useRef(project),mode=useRef(interactiveEditing),submit=useRef<(p:Project,force?:boolean)=>void>(()=>{}),cancel=useRef<()=>void>(()=>{});
  latest.current=project;mode.current=interactiveEditing;
  useEffect(()=>{
    let live=true,worker:Worker|null=null,job:{id:number;project:Project;interactive:boolean}|null=null,next=0;
    let completed:{project:Project|null;interactive:boolean}={project:null,interactive:false},idle=true;
    let timer:ReturnType<typeof setTimeout>|undefined,watchdog:ReturnType<typeof setTimeout>|undefined;
    const stop=()=>{clearTimeout(watchdog);worker?.terminate();worker=null;job=null;};
    const fail=(p:Project,error:string)=>{
      stop();completed={project:p,interactive:false};
      if(live&&p===latest.current)setResult(previous=>({...previous,failedProject:p,error,interactive:false,issues:[error]}));
    };
    const pump=()=>{
      if(!live||job)return;
      const p=latest.current;
      if(completed.project===p&&(!completed.interactive||!idle))return;
      if(!worker){try{start();}catch{setBackend('unavailable');fail(p,'Não foi possível iniciar a atualização.');return;}}
      const task={id:++next,project:p,interactive:mode.current&&!idle};job=task;
      watchdog=setTimeout(()=>{
        if(job!==task)return;stop();
        if(task.interactive){completed={project:task.project,interactive:true};idle=true;pump();}
        else if(task.project===latest.current)fail(task.project,'A atualização excedeu o tempo limite. Tente novamente ou ajuste o estudo.');
        else pump();
      },task.interactive?20000:60000);
      try{worker!.postMessage({id:task.id,project:p,interactive:task.interactive});}
      catch{fail(p,'Não foi possível enviar o estudo para atualização.');}
    };
    const start=()=>{
      const source=new MeshWorker();worker=source;setBackend('worker');
      source.onmessage=(event:MessageEvent<{id:number;mesh:MeshData;archIssues:string[];issues:string[];error?:string}>)=>{
        const finished=job;
        if(!live||worker!==source||!finished||finished.id!==event.data.id)return;
        clearTimeout(watchdog);job=null;const data=event.data;
        if(finished.project===latest.current){
          if(data.error){
            // Uma prévia mais leve pode falhar onde a resolução final funciona.
            if(finished.interactive){completed={project:finished.project,interactive:true};idle=true;}
            else{fail(finished.project,data.error);return;}
          }else{
            completed={project:finished.project,interactive:finished.interactive};
            setResult({project:finished.project,mesh:data.mesh,archIssues:data.archIssues,issues:data.issues,interactive:finished.interactive,hasMesh:true,failedProject:null,error:''});
          }
        }
        pump();
      };
      source.onerror=event=>{event.preventDefault();if(worker===source)fail(latest.current,'A atualização foi interrompida. Seu estudo permanece preservado.');};
      source.onmessageerror=()=>{if(worker===source)fail(latest.current,'Não foi possível receber a carroceria atualizada.');};
    };
    submit.current=(p,force=false)=>{
      clearTimeout(timer);idle=force||!mode.current;
      if(force)completed={project:null,interactive:false};
      setResult(previous=>previous.failedProject?{...previous,failedProject:null,error:''}:previous);
      if(!idle)timer=setTimeout(()=>{idle=true;pump();},180);
      if(worker&&job&&!job.interactive&&job.project!==p)stop();
      pump();
    };
    cancel.current=()=>{clearTimeout(timer);fail(latest.current,'Atualização cancelada. O estudo continua preservado.');};
    return()=>{live=false;clearTimeout(timer);stop();submit.current=()=>{};cancel.current=()=>{};};
  },[]);
  useEffect(()=>{if(project!==result.project||result.interactive)submit.current(project);},[project,interactiveEditing]);
  const failed=result.failedProject===project,pending=!failed&&(result.project!==project||result.interactive);
  return {...result,pending,error:failed?result.error:'',backend,retry:()=>submit.current(latest.current,true),cancel:()=>cancel.current()};
}
