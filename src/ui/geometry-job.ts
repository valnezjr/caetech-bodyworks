import {scopedFairProject} from '../core/scoped-fairing.ts';
import type {ScopedFairOptions} from '../core/scoped-fairing.ts';
import MeshWorker from '../core/mesh-worker.ts?worker&inline';
import {buildMesh,validateMesh,wheelArchIssues} from '../core/geometry.ts';
import type {MeshData} from '../core/geometry.ts';
import type {Project} from '../core/project.ts';
import {refineBody} from '../core/refine-body.ts';

function geometryJob<T>(request:object,fallback:()=>T):Promise<T>{
  return new Promise((resolve,reject)=>{
    let worker:Worker|undefined,finished=false;
    const stop=()=>{clearTimeout(timeout);worker?.terminate();};
    const fail=(error:unknown)=>{if(finished)return;finished=true;stop();reject(error);};
    const complete=(value:T)=>{if(finished)return;finished=true;stop();resolve(value);};
    const timeout=setTimeout(()=>fail(new Error('O processamento excedeu o tempo limite. Seu estudo permanece preservado. Tente novamente.')),60000);
    const runFallback=()=>{
      if(finished)return;
      stop();
      setTimeout(()=>{if(finished)return;try{complete(fallback());}catch(error){fail(error);}},0);
    };
    try{
      worker=new MeshWorker();
      worker.onmessage=({data})=>{
        if(data.error||data.issues?.length)fail(new Error(data.error??data.issues.join(' ')));
        else complete(data);
      };
      worker.onerror=event=>{event.preventDefault();runFallback();};
      worker.onmessageerror=()=>fail(new Error('Não foi possível receber o resultado do processamento. Seu estudo permanece preservado. Tente novamente.'));
      worker.postMessage({id:1,...request});
    }catch{runFallback();}
  });
}
export function refineGeometry(project:Project):Promise<{project:Project;changed:boolean;amount:number}>{
  return geometryJob({project,refine:true},()=>refineBody(project));
}
export async function exportGeometry(project:Project):Promise<MeshData>{
  const result=await geometryJob<{mesh:MeshData}>({project,subdivisions:12},()=>{
    const mesh=buildMesh(project,12),errors=[...wheelArchIssues(project),...validateMesh(mesh)];
    if(errors.length)throw new Error(errors.join(' '));
    return {mesh};
  });
  return result.mesh;
}

export function scopedRefineGeometry(project:Project,options:ScopedFairOptions):Promise<{project:Project;changed:boolean;amount:number;maxDisplacement:number}>{return geometryJob({project,fair:options},()=>scopedFairProject(project,options));}
