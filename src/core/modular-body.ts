import {parseAssembly,resizeAssemblyModule,updateAssembly,assemblyBaseId} from './assembly-model.ts';
import type {AssemblyConfig} from './assembly-model.ts';
export type Point3=[number,number,number];
export interface BodyNode {id:string;name:string;position:Point3}
export interface BodyEdge {id:string;name:string;start:string;end:string;handles:[Point3,Point3];axis:'along'|'across';join:'smooth'|'crease'}
export interface BodyModule {id:string;name:string;enabled:boolean;connection:'joined'|'separate';offset:Point3}
export interface BodyPatch {id:string;module:string;name:string;u0:string;u1:string;v0:string;v1:string;material:0|1|4}
export interface ModularBody {assembly?:AssemblyConfig;version:1;mirror:boolean;thickness:number;nodes:BodyNode[];edges:BodyEdge[];modules:BodyModule[];patches:BodyPatch[]}
const fail=():never=>{throw new Error('Rede de superfícies inválida: confira nós, bordas e módulos.');};
const object=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:fail();
const label=(v:unknown)=>typeof v==='string'&&v.trim().length>0&&v.length<=100?v:fail();
const point=(v:unknown):Point3=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=15000)?v.map(n=>n||0) as Point3:fail();
const list=(v:unknown,max:number)=>Array.isArray(v)&&v.length>0&&v.length<=max?v:fail();
export function parseModularBody(value:unknown):ModularBody{
 const b=object(value);if(b.version!==1||typeof b.mirror!=='boolean'||typeof b.thickness!=='number'||!Number.isFinite(b.thickness)||b.thickness<1||b.thickness>20)fail();
 const nodes=list(b.nodes,2048).map(v=>{const n=object(v);return {id:label(n.id),name:label(n.name),position:point(n.position)};});
 const edges=list(b.edges,4096).map(v=>{const e=object(v);if(!['along','across'].includes(e.axis as string)||!['smooth','crease'].includes(e.join as string)||!Array.isArray(e.handles)||e.handles.length!==2)fail();return {id:label(e.id),name:label(e.name),start:label(e.start),end:label(e.end),handles:(e.handles as unknown[]).map(point) as [Point3,Point3],axis:e.axis as BodyEdge['axis'],join:e.join as BodyEdge['join']};});
 const modules=list(b.modules,64).map(v=>{const m=object(v);if(typeof m.enabled!=='boolean'||!['joined','separate'].includes(m.connection as string))fail();return {id:label(m.id),name:label(m.name),enabled:m.enabled as boolean,connection:m.connection as BodyModule['connection'],offset:point(m.offset)};});
 const patches=list(b.patches,2048).map(v=>{const p=object(v);if(![0,1,4].includes(p.material as number))fail();return {id:label(p.id),module:label(p.module),name:label(p.name),u0:label(p.u0),u1:label(p.u1),v0:label(p.v0),v1:label(p.v1),material:p.material as BodyPatch['material']};});
 for(const rows of [nodes,edges,modules,patches])if(new Set(rows.map(r=>r.id)).size!==rows.length)fail();
 const ns=new Map(nodes.map(n=>[n.id,n])),es=new Map(edges.map(e=>[e.id,e])),uses=new Map<string,number>();
 if(!modules.some(m=>m.enabled))fail();
 for(const e of edges)if(!ns.has(e.start)||!ns.has(e.end)||e.start===e.end||Math.hypot(...ns.get(e.start)!.position.map((v,j)=>v-ns.get(e.end)!.position[j]))<1)fail();
 for(const p of patches){const a=es.get(p.u0),b=es.get(p.u1),c=es.get(p.v0),d=es.get(p.v1);if(!a||!b||!c||!d||!modules.some(m=>m.id===p.module)||new Set([p.u0,p.u1,p.v0,p.v1]).size!==4)fail();
  if(a!.start!==c!.start||a!.end!==d!.start||b!.start!==c!.end||b!.end!==d!.end)fail();
  for(const id of [p.u0,p.u1,p.v0,p.v1]){uses.set(id,(uses.get(id)??0)+1);if(uses.get(id)!>2)fail();}
 }
 if(b.mirror&&nodes.some(n=>n.position[2]<0))fail();
 return {...(b.assembly===undefined?{}:{assembly:parseAssembly(b.assembly)}),version:1,mirror:b.mirror as boolean,thickness:b.thickness as number,nodes,edges,modules,patches};
}
export function edgeControls(body:ModularBody,id:string):Point3[]{const e=body.edges.find(e=>e.id===id)!;return [body.nodes.find(n=>n.id===e.start)!.position,...e.handles,body.nodes.find(n=>n.id===e.end)!.position];}
const basis=(t:number)=>[(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3];
export function edgePoint(body:ModularBody,id:string,t:number):Point3{const b=basis(t),c=edgeControls(body,id);return [0,1,2].map(j=>c.reduce((s,p,i)=>s+p[j]*b[i],0)) as Point3;}
export function patchNet(body:ModularBody,patch:BodyPatch):Point3[][]{
 const net=Array.from({length:4},()=>Array<Point3>(4)),u0=edgeControls(body,patch.u0),u1=edgeControls(body,patch.u1),v0=edgeControls(body,patch.v0),v1=edgeControls(body,patch.v1);
 for(let k=0;k<4;k++){net[0][k]=u0[k];net[3][k]=u1[k];net[k][0]=v0[k];net[k][3]=v1[k];}
 for(const [i,j,a,b,c] of [[1,1,[1,0],[0,1],[0,0]],[1,2,[1,3],[0,2],[0,3]],[2,1,[2,0],[3,1],[3,0]],[2,2,[2,3],[3,2],[3,3]]] as const)net[i][j]=[0,1,2].map(k=>net[a[0]][a[1]][k]+net[b[0]][b[1]][k]-net[c[0]][c[1]][k]) as Point3;
 return net;
}
export function netPoint(net:Point3[][],u:number,v:number):Point3{const a=basis(u),b=basis(v);return [0,1,2].map(k=>net.reduce((sum,row,i)=>sum+row.reduce((s,p,j)=>s+p[k]*a[i]*b[j],0),0)) as Point3;}
export function patchPoint(body:ModularBody,id:string,u:number,v:number):Point3{return netPoint(patchNet(body,body.patches.find(p=>p.id===id)!),u,v);}
function derivative(body:ModularBody,e:BodyEdge,node:string):Point3{const p=body.nodes.find(n=>n.id===node)!.position,start=e.start===node;return p.map((v,j)=>3*(start?e.handles[0][j]-v:v-e.handles[1][j])) as Point3;}
function setDerivative(body:ModularBody,e:BodyEdge,node:string,d:Point3){const p=body.nodes.find(n=>n.id===node)!.position,start=e.start===node;e.handles[start?0:1]=p.map((v,j)=>(v+(start?1:-1)*d[j]/3)||0) as Point3;}
export function moveBodyNode(source:ModularBody,id:string,position:Point3):ModularBody{
 const b=structuredClone(source),node=b.nodes.find(n=>n.id===id)!;const delta=position.map((v,j)=>v-node.position[j]);node.position=[...position];
 for(const e of b.edges)for(const [endpoint,handle] of [[e.start,0],[e.end,1]] as const)if(endpoint===id)e.handles[handle]=e.handles[handle].map((v,j)=>(v+delta[j])||0) as Point3;
 return parseModularBody(b);
}
export function setEdgeJoin(source:ModularBody,id:string,join:BodyEdge['join']):ModularBody{
 const b=structuredClone(source),edge=b.edges.find(e=>e.id===id)!;edge.join=join;
 for(const node of [edge.start,edge.end]){
  const transverse=b.edges.filter(e=>e.axis!==edge.axis&&(e.start===node||e.end===node));
  if(join==='smooth'&&transverse.length===2){const ds=transverse.map(e=>derivative(b,e,node)),d=ds[0].map((v,j)=>(v+ds[1][j])/2) as Point3;for(const e of transverse)setDerivative(b,e,node,d);}
  if(join==='crease')for(const e of transverse){const a=b.nodes.find(n=>n.id===e.start)!.position,c=b.nodes.find(n=>n.id===e.end)!.position;setDerivative(b,e,node,a.map((v,j)=>(c[j]-v)*.8) as Point3);}
 }
 return parseModularBody(b);
}
export function moveBodyHandle(source:ModularBody,id:string,handle:0|1,position:Point3):ModularBody{
 const b=structuredClone(source),edge=b.edges.find(e=>e.id===id)!,node=handle===0?edge.start:edge.end;edge.handles[handle]=[...position];
 const smooth=b.edges.some(e=>e.axis!==edge.axis&&e.join==='smooth'&&(e.start===node||e.end===node));
 if(smooth)for(const other of b.edges.filter(e=>e.id!==id&&e.axis===edge.axis&&(e.start===node||e.end===node)))setDerivative(b,other,node,derivative(b,edge,node));
 return parseModularBody(b);
}
export function duplicateBodyModule(source:ModularBody,id:string):ModularBody{
 if(source.assembly)throw new Error('Neste editor, adicione partes pelo destino no carro.');
 const b=structuredClone(source),original=b.modules.find(m=>m.id===id)!;let suffix=`-copy-${b.modules.length}`;while(b.modules.some(m=>m.id===id+suffix))suffix+='-new';const patches=b.patches.filter(p=>p.module===id),edgeIds=new Set(patches.flatMap(p=>[p.u0,p.u1,p.v0,p.v1])),edges=b.edges.filter(e=>edgeIds.has(e.id)),nodeIds=new Set(edges.flatMap(e=>[e.start,e.end]));
 b.nodes.push(...b.nodes.filter(n=>nodeIds.has(n.id)).map(n=>({...structuredClone(n),id:n.id+suffix})));
 b.edges.push(...edges.map(e=>({...structuredClone(e),id:e.id+suffix,start:e.start+suffix,end:e.end+suffix})));
 b.modules.push({...structuredClone(original),id:id+suffix,name:original.name+' · cópia',connection:'separate',offset:[0,180,100]});
 b.patches.push(...patches.map(p=>({...p,id:p.id+suffix,module:id+suffix,u0:p.u0+suffix,u1:p.u1+suffix,v0:p.v0+suffix,v1:p.v1+suffix})));
 return parseModularBody(b);
}

/** Dimensões da autoria; nós de fronteira pertencem aos dois módulos. */
export function moduleBounds(body:ModularBody,id:string){
 const patches=body.patches.filter(p=>p.module===id),ids=new Set(patches.flatMap(p=>[p.u0,p.u1,p.v0,p.v1]));
 const nodes=new Set(body.edges.filter(e=>ids.has(e.id)).flatMap(e=>[e.start,e.end]));
 const points=body.nodes.filter(n=>nodes.has(n.id));
 if(!points.length)throw new Error('Módulo sem superfície.');
 const min=[0,1,2].map(k=>Math.min(...points.map(n=>n.position[k]))) as Point3;
 const max=[0,1,2].map(k=>Math.max(...points.map(n=>n.position[k]))) as Point3;
 return {nodes,min,max,size:max.map((v,k)=>v-min[k]) as Point3};
}
export function resizeBodyModule(source:ModularBody,id:string,axis:0|1|2,size:number):ModularBody{
 if(source.assembly)return parseModularBody(resizeAssemblyModule(source,id,axis,size));
 if(!Number.isFinite(size)||size<10||size>10000)throw new Error('Dimensão deve estar entre 10 e 10.000 mm.');
 const bounds=moduleBounds(source,id),old=bounds.size[axis];
 if(old<1)throw new Error('Este módulo não tem extensão neste eixo.');
 const body=structuredClone(source),scale=size/old;
 // Escala local; a borda compartilhada deforma também a superfície vizinha.
 const transform=(p:Point3):Point3=>p.map((v,k)=>k===axis?(bounds.min[k]+(v-bounds.min[k])*scale)||0:v) as Point3;
 for(const node of body.nodes)if(bounds.nodes.has(node.id))node.position=transform(node.position);
 for(const edge of body.edges){
  if(bounds.nodes.has(edge.start))edge.handles[0]=transform(edge.handles[0]);
  if(bounds.nodes.has(edge.end))edge.handles[1]=transform(edge.handles[1]);
 }
 return parseModularBody(body);
}

/** Prolonga a borda traseira livre, reaproveitando os mesmos nós e arestas. */
export function extendBodyModule(source:ModularBody,id:string,length=500):ModularBody{
 if(source.assembly)throw new Error('Ajuste o comprimento do carro ou adicione uma parte por região.');
 if(!Number.isFinite(length)||length<10||length>5000)throw new Error('Comprimento da extensão deve estar entre 10 e 5.000 mm.');
 const module=source.modules.find(m=>m.id===id);
 if(!module||module.connection!=='joined')throw new Error('Selecione um módulo conectado.');
 const bounds=moduleBounds(source,id),uses=new Map<string,number>();
 for(const p of source.patches)for(const e of [p.u0,p.u1,p.v0,p.v1])uses.set(e,(uses.get(e)??0)+1);
 const edges=new Map(source.edges.map(e=>[e.id,e])),nodes=new Map(source.nodes.map(n=>[n.id,n]));
 const candidates=source.patches.filter(p=>p.module===id).map(p=>edges.get(p.u1)!).filter(e=>uses.get(e.id)===1&&[e.start,e.end].every(n=>Math.abs(nodes.get(n)!.position[0]-bounds.max[0])<.01));
 if(!candidates.length)throw new Error('Este módulo não tem borda traseira livre. Selecione a última extensão.');
 const b=structuredClone(source);let suffix=`extension-${b.modules.length}`;
 while(b.modules.some(m=>m.id===suffix))suffix+='-next';
 const translate=(p:Point3):Point3=>[p[0]+length,p[1],p[2]],nodeIds=new Set(candidates.flatMap(e=>[e.start,e.end]));
 b.modules.push({id:suffix,name:`Extensão · ${module.name}`.slice(0,80),enabled:true,connection:'joined',offset:[0,0,0]});
 for(const nodeId of nodeIds){
  const n=nodes.get(nodeId)!;b.nodes.push({...structuredClone(n),id:`${suffix}-${nodeId}`,position:translate(n.position)});
  b.edges.push({id:`${suffix}-along-${nodeId}`,name:'Ligação longitudinal',start:nodeId,end:`${suffix}-${nodeId}`,handles:[[n.position[0]+length/3,n.position[1],n.position[2]],[n.position[0]+2*length/3,n.position[1],n.position[2]]],axis:'along',join:'smooth'});
 }
 for(const edge of candidates){
  const endId=`${suffix}-${edge.id}`;
  b.edges.push({...structuredClone(edge),id:endId,start:`${suffix}-${edge.start}`,end:`${suffix}-${edge.end}`,handles:edge.handles.map(translate) as [Point3,Point3]});
  b.patches.push({id:`${suffix}-patch-${edge.id}`,module:suffix,name:'Superfície de extensão',u0:edge.id,u1:endId,v0:`${suffix}-along-${edge.start}`,v1:`${suffix}-along-${edge.end}`,material:0});
 }
 return parseModularBody(b);
}

export function removeBodyModule(source:ModularBody,id:string):ModularBody{
 if(source.assembly){if(id===assemblyBaseId)throw new Error('A carroceria principal não pode ser removida.');return parseModularBody(updateAssembly(source,{...source.assembly,parts:source.assembly.parts.filter(p=>p.kind!==id)}));}
 const body=structuredClone(source);body.modules=body.modules.filter(m=>m.id!==id);
 if(!body.modules.some(m=>m.enabled))throw new Error('Mantenha pelo menos um módulo ativo.');
 body.patches=body.patches.filter(p=>p.module!==id);
 const edges=new Set(body.patches.flatMap(p=>[p.u0,p.u1,p.v0,p.v1]));body.edges=body.edges.filter(e=>edges.has(e.id));
 const nodes=new Set(body.edges.flatMap(e=>[e.start,e.end]));body.nodes=body.nodes.filter(n=>nodes.has(n.id));
 return parseModularBody(body);
}
