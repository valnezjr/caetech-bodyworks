import {useEffect,useState} from 'react';
import type {ReactNode} from 'react';
import {Badge,Button,Field} from 'mothership-ds';
import {assemblyBaseId,assemblyCatalog,assemblyPreset,assemblyPresets,updateAssembly} from '../core/assembly-model.ts';
import type {AssemblyConfig,AssemblyKind,AssemblyPresetId} from '../core/assembly-model.ts';
import type {ModularBody} from '../core/modular-body.ts';
import {parseProject} from '../core/project.ts';
import type {Project} from '../core/project.ts';
import {ModularRefinement} from './ModularRefinement.tsx';
type Slider=(label:string,value:number,min:number,max:number,change:(value:number)=>void,step?:number,unit?:string)=>ReactNode;
interface Props {project:Project;selected:string;onSelect:(id:string)=>void;onProject:(p:Project)=>void;onPreview:(body:ModularBody|null)=>void;slider:Slider;begin:()=>void;end:()=>void;onAdvanced:()=>void}
export function CarBodyEditor({project,selected,onSelect,onProject,onPreview,slider,begin,end,onAdvanced}:Props){
 const body=project.modularBody!,c=body.assembly!,module=body.modules.find(m=>m.id===selected)??body.modules[0],part=c.parts.find(p=>p.kind===module.id);
 const [error,setError]=useState(''),[pending,setPending]=useState<AssemblyKind|null>(null);
 const item=pending&&!c.parts.some(p=>p.kind===pending)?assemblyCatalog.find(t=>t.kind===pending):undefined;
 const available=assemblyCatalog.filter(t=>!c.parts.some(p=>p.kind===t.kind));
 function apply(config:AssemblyConfig){
  try{
   const next={...config,wheelbase:Math.min(config.wheelbase,config.length-Math.max(900,2*(config.wheelRadius+120))),parts:config.parts.map(p=>p.kind==='cabin'?{...p,width:Math.min(p.width,config.width-160),length:Math.min(p.length,config.length*.85)}:p)};
   const modularBody=updateAssembly(body,next);
   onProject(parseProject({...project,modularBody,length:next.length,wheelbase:next.wheelbase,frontOverhang:(next.length-next.wheelbase)/2,floor:next.clearance}));setError('');
  }catch(e){setError(e instanceof Error?e.message:String(e));}
 }
 const edit=(values:Partial<NonNullable<typeof part>>)=>{if(part)apply({...c,parts:c.parts.map(p=>p.kind===part.kind?{...p,...values}:p)});};
 useEffect(()=>{
  if(!item||c.parts.some(p=>p.kind===item.kind)){onPreview(null);return;}
  try{const next=updateAssembly(body,{...c,parts:[...c.parts,{kind:item.kind,length:item.length,height:item.height,width:item.width}]});onPreview({...next,modules:next.modules.filter(m=>m.id===item.kind),patches:next.patches.filter(p=>p.module===item.kind)});}catch{onPreview(null);}
  return()=>onPreview(null);
 },[body,pending,onPreview]);
 return <div className="car-body-editor"><div className="panel-title"><h2>{module.name}</h2><Badge>{part?'Editar parte':'Forma geral'}</Badge></div>
 {error&&<p role="alert">{error}</p>}
 <p className="layer-description">{part?assemblyCatalog.find(t=>t.kind===part.kind)?.target:'Ajuste as proporções do carro. A cabine e os arcos das rodas acompanham a carroceria.'}</p>
 {!part?<>
  <Field label="Silhueta"><select aria-label="Silhueta do carro" value={c.silhouette} onChange={e=>{end();const next=assemblyPreset(e.target.value as AssemblyPresetId);apply({...next,parts:[...next.parts,...c.parts.filter(p=>!['nose','cabin','tail'].includes(p.kind))]});onSelect(assemblyBaseId);}}>{assemblyPresets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
  {slider('Comprimento do carro',c.length,2500,6500,length=>apply({...c,length,wheelbase:Math.min(c.wheelbase,length-900)}),10)}
  {slider('Largura do carro',c.width,1200,2400,width=>apply({...c,width}),10)}
  {slider('Altura do capô',c.height,450,950,height=>apply({...c,height}),10)}
  {slider('Entre-eixos',c.wheelbase,1400,c.length-Math.max(900,2*(c.wheelRadius+120)),wheelbase=>apply({...c,wheelbase}),10)}
  {slider('Altura do solo',c.clearance,60,250,clearance=>apply({...c,clearance}),5)}
  {slider('Diâmetro das rodas',c.wheelRadius*2,500,840,diameter=>apply({...c,wheelRadius:diameter/2}),10)}
 </>:<>
  {slider(part.kind==='nose'?'Comprimento da frente':part.kind==='tail'?'Comprimento da traseira':part.kind==='cabin'?'Comprimento da cabine':'Extensão da região',part.length,part.kind==='cabin'?1000:200,part.kind==='cabin'?Math.min(4000,c.length*.85):2000,length=>edit({length}),10)}
  {slider(part.kind==='nose'||part.kind==='tail'?'Queda da extremidade':part.kind==='cabin'?'Altura da cabine':'Relevo da região',part.height,10,part.kind==='cabin'?1000:300,height=>edit({height}),5)}
  {['nose','tail','cabin'].includes(part.kind)?slider(part.kind==='cabin'?'Largura da cabine':'Largura na extremidade',part.width,700,part.kind==='cabin'?c.width-160:c.width,width=>edit({width}),10):['front-fenders','rear-fenders','pontoon','sill','blade'].includes(part.kind)?slider('Alargamento por lado',part.width,10,350,width=>edit({width}),5):null}
  {part.kind==='cabin'&&<>{slider('Posição da cabine',c.cabinPosition*100,32,70,value=>apply({...c,cabinPosition:value/100}),1,'%')}<label className="arch-toggle"><input type="checkbox" checked={c.glazing} onChange={e=>{end();apply({...c,glazing:e.target.checked});}}/>Mostrar vidros</label></>}
 </>}
 <section className="car-parts"><h3>Adicionar uma parte</h3><p className="layer-description">Cada parte já tem seu lugar no carro. Escolha para ver a prévia.</p>
 <div className="car-part-options">{available.filter(t=>!['channel','cover','compartment','blade','diffuser'].includes(t.kind)).map(t=><button type="button" key={t.kind} aria-pressed={pending===t.kind} onClick={()=>{end();setPending(t.kind);}}>{t.name}</button>)}</div>
 <details><summary>Mais formas</summary><div className="car-part-options">{available.filter(t=>['channel','cover','compartment','blade','diffuser'].includes(t.kind)).map(t=><button type="button" key={t.kind} aria-pressed={pending===t.kind} onClick={()=>{end();setPending(t.kind);}}>{t.name}</button>)}</div></details>
 {item&&<div className="car-attachment" role="status"><strong>{item.name}</strong><p>{item.target}. A região azul mostra a mudança.</p><Button size="sm" onClick={()=>{end();apply({...c,parts:[...c.parts,{kind:item.kind,length:item.length,height:item.height,width:item.width}]});onSelect(item.kind);setPending(null);}}>Adicionar {item.name.toLowerCase()}</Button><Button size="sm" onClick={()=>setPending(null)}>Cancelar prévia</Button></div>}
 </section>
 {part&&<Button size="sm" onClick={()=>{end();apply({...c,parts:c.parts.filter(p=>p.kind!==part.kind)});onSelect(assemblyBaseId);setPending(null);}}>Remover {module.name.toLowerCase()}</Button>}
 <details className="car-advanced"><summary>Edição avançada</summary>
 <ModularRefinement body={body} id={module.id} slider={slider} change={operation=>{try{onProject(parseProject({...project,modularBody:operation()}));setError('');}catch(e){setError(e instanceof Error?e.message:String(e));}}}/>
 <p className="layer-description">Para curvas, recortes e ferramentas anteriores, inicie um estudo por seções. Salve este carro antes de trocar.</p><Button size="sm" onClick={onAdvanced}>Abrir editor por seções</Button>
 </details>
 </div>;
}
