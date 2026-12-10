import {ModularRefinement} from './ModularRefinement.tsx';
import {useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {Badge,Button,Field,Input} from 'mothership-ds';
import {duplicateBodyModule,moduleBounds,resizeBodyModule,parseModularBody,removeBodyModule} from '../core/modular-body.ts';
import type {ModularBody} from '../core/modular-body.ts';
import {moduleCatalog,moduleAttachment,addCatalogModule} from '../core/module-catalog.ts';
import type {ModuleSlot} from '../core/module-catalog.ts';
type Slider=(label:string,value:number,min:number,max:number,change:(value:number)=>void,step?:number,unit?:string)=>ReactNode;
export function ModularBodyEditor({body,selected,onSelect,change,slider,begin,end,onPreview}:{body:ModularBody;selected:string;onSelect:(id:string)=>void;change:(body:ModularBody)=>void;slider:Slider;begin:()=>void;end:()=>void;onPreview:(body:ModularBody|null)=>void}){
 const [error,setError]=useState('');
 const edit=(operation:()=>ModularBody)=>{try{change(operation());setError('');}catch(e){setError(e instanceof Error?e.message:String(e));}};
 const [templateId,setTemplate]=useState('volume'),[slotOverride,setSlot]=useState<ModuleSlot|null>(null);
 const module=body.modules.find(m=>m.id===selected)??body.modules[0],bounds=moduleBounds(body,module.id);
 const template=moduleCatalog.find(t=>t.id===templateId)!,slot=slotOverride??template.slot,attachment=moduleAttachment(body,module.id,slot);
 useEffect(()=>{
  if(!attachment.edges.length||body.modules.length>=64){onPreview(null);return;}
  try{const next=addCatalogModule(body,module.id,template.id,slot),last=next.modules.at(-1)!;onPreview({...next,modules:[last],patches:next.patches.filter(p=>p.module===last.id)});}catch{onPreview(null);}
  return()=>onPreview(null);
 },[body,module.id,template.id,slot,onPreview]);
 const add=(operation:()=>ModularBody)=>{end();try{const next=operation();change(next);onSelect(next.modules.at(-1)!.id);setError('');}catch(e){setError(e instanceof Error?e.message:String(e));}};
 return <div className="modular-editor"><div className="panel-title"><h2>Composição modular</h2><Badge>Experimental</Badge></div>
 {error&&<p role="alert">{error}</p>}<p className="layer-description">Clique numa parte do modelo ou selecione abaixo. Adicione uma forma: ela nasce conectada à borda indicada. Arraste as alças para ajustar.</p>
 <Field label="Módulo"><select aria-label="Módulo" value={module.id} onChange={e=>{end();onSelect(e.target.value);}}>{body.modules.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
 <Field label="Nome da parte"><Input aria-label="Nome da parte" value={module.name} maxLength={80} onFocus={begin} onBlur={end} onChange={e=>{if(e.target.value.trim())edit(()=>parseModularBody({...body,modules:body.modules.map(m=>m.id===module.id?{...m,name:e.target.value}:m)}));}}/></Field>
 {(['Comprimento do módulo','Altura do módulo','Largura da metade do módulo'] as const).map((label,axis)=>bounds.size[axis]>=1&&<div key={label}>{slider(label,bounds.size[axis],10,5000,value=>edit(()=>resizeBodyModule(body,module.id,axis as 0|1|2,value)))}</div>)}
 <p className="layer-description">A largura é medida na metade autoral; o outro lado é espelhado. A borda compartilhada acompanha a edição e pode alterar a parte vizinha.</p>
 <section className="inspector-group"><div className="inspector-group-content"><h3>Adicionar módulo</h3>
 <Field label="Forma"><select aria-label="Forma do módulo" value={templateId} onChange={e=>{setTemplate(e.target.value);setSlot(null);}}>{['Estrutura','Laterais','Acabamento'].map(group=><optgroup key={group} label={group}>{moduleCatalog.filter(t=>t.group===group).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}</select></Field>
 <p className="layer-description">{template.description}</p>
 <Field label="Encaixe"><select aria-label="Borda de encaixe" value={slot} onChange={e=>setSlot(e.target.value as ModuleSlot)}><option value="front">Dianteira</option><option value="rear">Traseira</option><option value="side">Lateral externa</option></select></Field>
 <p className="layer-description" role="status">{attachment.reason||`Pronto para conectar em ${module.name}. Prévia translúcida no modelo. Posição e simetria automáticas.`}</p>
 <Button size="sm" disabled={!attachment.edges.length||body.modules.length>=64} onClick={()=>add(()=>addCatalogModule(body,module.id,template.id,slot))}>Adicionar e conectar</Button>
 </div></section>
 <ModularRefinement body={body} id={module.id} change={edit} slider={slider}/>
 <details className="inspector-group"><summary>Reutilizar uma peça personalizada</summary><div className="inspector-group-content"><Button size="sm" disabled={body.modules.length>=64} onClick={()=>add(()=>duplicateBodyModule(body,module.id))}>Duplicar como peça separada</Button><p className="layer-description">Opcional. A cópia fica independente e usa deslocamento próprio; não conecta automaticamente.</p></div></details>
 {module.connection==='separate'&&<><p className="layer-description">Peça independente.</p>{(['Posição longitudinal','Posição vertical','Posição lateral'] as const).map((label,axis)=><div key={label}>{slider(label,module.offset[axis],axis===2?0:-5000,5000,value=>edit(()=>parseModularBody({...body,modules:body.modules.map(m=>m.id===module.id?{...m,offset:m.offset.map((v,k)=>k===axis?value:v)}:m)})))}</div>)}</>}
 <Button size="sm" disabled={body.modules.length<=1} onClick={()=>{end();edit(()=>removeBodyModule(body,module.id));onSelect('');}}>Remover módulo selecionado</Button>
 <p className="layer-description">Remover deixa as partes vizinhas no lugar. Use Desfazer para recuperar. Superfícies experimentais: sem vidros, recortes de roda ou garantia de suavidade entre peças.</p>
 </div>;
}
