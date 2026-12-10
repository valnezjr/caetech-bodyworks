import {useState} from 'react';
import type {ReactNode} from 'react';
import {Field} from 'mothership-ds';
import {moduleBounds,moveBodyNode,moveBodyHandle,setEdgeJoin} from '../core/modular-body.ts';
import type {ModularBody,Point3} from '../core/modular-body.ts';
export function ModularRefinement({body,id,change,slider}:{body:ModularBody;id:string;change:(operation:()=>ModularBody)=>void;slider:(label:string,value:number,min:number,max:number,change:(value:number)=>void)=>ReactNode}){
 const [nodeId,setNode]=useState(''),[edgeId,setEdge]=useState('');
 const bounds=moduleBounds(body,id),nodes=body.nodes.filter(n=>bounds.nodes.has(n.id));
 const ids=new Set(body.patches.filter(p=>p.module===id).flatMap(p=>[p.u0,p.u1,p.v0,p.v1])),edges=body.edges.filter(e=>ids.has(e.id));
 const node=nodes.find(n=>n.id===nodeId)??nodes[0],edge=edges.find(e=>e.id===edgeId)??edges[0];
 return <details className="inspector-group"><summary>Refinar pontos e transições</summary><div className="inspector-group-content">
 <p className="layer-description">Controles locais da superfície. Um ponto compartilhado altera os dois módulos. As alterações não garantem G2 nem ausência de auto-interseção.</p>
 <Field label="Ponto"><select aria-label="Ponto do módulo" value={node.id} onChange={e=>setNode(e.target.value)}>{nodes.map((n,i)=><option key={n.id} value={n.id}>{i+1} · {n.name}</option>)}</select></Field>
 {(['X','Y','Z'] as const).map((axis,k)=>body.mirror&&k===2&&node.position[2]===0?<p key={axis} className="layer-description">Z fixo no plano de simetria.</p>:<div key={axis}>{slider(`Ponto ${axis}`,node.position[k],k===2?0:-5000,5000,value=>change(()=>moveBodyNode(body,node.id,node.position.map((v,j)=>j===k?value:v) as Point3)))}</div>)}
 <Field label="Borda"><select aria-label="Borda do módulo" value={edge.id} onChange={e=>setEdge(e.target.value)}>{edges.map((e,i)=><option key={e.id} value={e.id}>{i+1} · {e.name}</option>)}</select></Field>
 <Field label="Tratamento das tangentes"><select aria-label="Tratamento das tangentes" value={edge.join} onChange={e=>change(()=>setEdgeJoin(body,edge.id,e.target.value as typeof edge.join))}><option value="crease">Marcada</option><option value="smooth">Alinhada</option></select></Field>
 <details><summary>Alças Bézier da borda</summary>{([0,1] as const).map(handle=><div key={handle}>{(['X','Y','Z'] as const).map((axis,k)=><div key={axis}>{slider(`Alça ${handle+1} ${axis}`,edge.handles[handle][k],k===2?0:-5000,5000,value=>change(()=>moveBodyHandle(body,edge.id,handle,edge.handles[handle].map((v,j)=>j===k?value:v) as Point3)))}</div>)}</div>)}</details>
 </div></details>;
}
