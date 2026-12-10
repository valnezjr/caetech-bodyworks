import {scopedFairProject} from './scoped-fairing.ts';
import type {ScopedFairOptions} from './scoped-fairing.ts';
import {buildMesh,validateMesh,wheelArchIssues} from './geometry.ts';
import type {Project} from './project.ts';
import {refineBody} from './refine-body.ts';
self.onmessage=(event:MessageEvent<{id:number;project:Project;subdivisions?:number;refine?:boolean;fair?:ScopedFairOptions;interactive?:boolean}>)=>{
  const {id,project}=event.data;
  try{
    const refinement=event.data.fair?scopedFairProject(project,event.data.fair):event.data.refine?refineBody(project):undefined;
    const subdivisions=event.data.interactive?6:event.data.subdivisions===12||project.refinement?12:6;
    const mesh=refinement?.mesh??buildMesh(project,subdivisions,!!event.data.interactive),archIssues=wheelArchIssues(refinement?.project??project),issues=[...archIssues,...validateMesh(mesh)];
    const buffers=[...(mesh.bodyNormals?[mesh.bodyNormals.buffer]:[]),mesh.positions.buffer,mesh.indices.buffer,mesh.uv.buffer,...(mesh.regions?[mesh.regions.buffer]:[]),...(mesh.parts??[]).flatMap(part=>[part.mesh.positions.buffer,part.mesh.indices.buffer,part.mesh.uv.buffer])];
    (self as unknown as Worker).postMessage({id,mesh,archIssues,issues,...(refinement?{project:refinement.project,changed:refinement.changed,amount:refinement.amount,...('maxDisplacement'in refinement?{maxDisplacement:refinement.maxDisplacement}:{})}:{})},buffers);
  }catch(error){(self as unknown as Worker).postMessage({id,error:error instanceof Error?error.message:String(error)});}
};
