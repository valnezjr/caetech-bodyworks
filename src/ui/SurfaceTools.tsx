import {useState,useEffect} from 'react';
import {Button,Field,Input} from 'mothership-ds';
import type {Project} from '../core/project.ts';
import {insertSurfaceCorner,removeSurfaceCorners} from '../core/surface-loops.ts';
import type {SurfaceLoop,SurfacePoint} from '../core/surface-loops.ts';
export interface SurfaceDraft {name:string;kind:SurfaceLoop['kind'];mirror:boolean;centerSymmetry?:boolean;points:SurfacePoint[]}
interface Props {project:Project;selected:string;draft:SurfaceDraft|null;onDraw:(draft:SurfaceDraft,view:'side'|'top'|'perspective')=>void;onDraft:(draft:SurfaceDraft|null)=>void;onFinish:()=>void;onSelect:(id:string)=>void;onChange:(loops:SurfaceLoop[])=>void;onConvert:()=>void}
export function SurfaceTools({project,selected,draft,onDraw,onDraft,onFinish,onSelect,onChange,onConvert}:Props){
 const loops=project.surfaceLoops??[],active=loops.find(l=>l.id===selected);
 const [name,setName]=useState(active?.name??'');useEffect(()=>setName(active?.name??''),[active?.id,active?.name]);
 const [corners,setCorners]=useState<number[]>([]),[radius,setRadius]=useState('18'),[cornerError,setCornerError]=useState('');
 useEffect(()=>{setCornerError('');setCorners(active?active.contour.knots.slice(0,-1).map((_,i)=>i):[]);setRadius(String(active?.cornerRadii?.[0]??18));},[active?.id]);
 const update=(values:Partial<SurfaceLoop>)=>onChange(loops.map(l=>l.id===selected?{...l,...values}:l));
 const automaticRadius=()=>{if(!active)return;const value=active.kind==='window'?Math.max(18,active.width*2):12;setRadius(String(value));update({cornerRadii:active.contour.knots.slice(0,-1).map(()=>value)});};
 const editPoints=(insert:boolean)=>{if(!active)return;try{const next=insert?insertSurfaceCorner(active,corners[0]):removeSurfaceCorners(active,corners);onChange(loops.map(l=>l.id===selected?next:l));setCorners(insert?[corners[0]+1]:[]);setCornerError('');}catch(error){setCornerError(error instanceof Error?error.message:String(error));}};
 const applyRadius=()=>{if(!active)return;const value=Number(radius);if(!radius.trim()||!Number.isFinite(value)||value<0||value>1000)return;update({cornerRadii:active.contour.knots.slice(0,-1).map((_,i)=>corners.includes(i)?value:active.cornerRadii?.[i]??0)});};
 return <div className="design-line-editor surface-tools">
  <div className="panel-title"><h2>Vidros e painéis por pontos</h2><span className="eyebrow">Micro</span></div>
  <p className="layer-description">Clique ponto a ponto sobre a chapa. Feche no primeiro ponto ou pressione Enter. Esc cancela e Backspace retira o último ponto.</p>
  {project.sideWindows?.enabled&&!draft&&<small>Ao concluir uma janela lateral por pontos, a geração lateral anterior será desativada e preservada no histórico.</small>}
  {project.sideWindows?.enabled&&!draft&&<Button size="sm" onClick={onConvert}>Editar cantos das janelas anteriores</Button>}
  {!draft?<div className="design-line-actions">
   {([['Para-brisa','window',false,'perspective'],['Vigia','window',false,'top'],['Janela lateral','window',true,'side'],['Porta','panel',true,'side'],['Capô','panel',false,'top'],['Porta-malas','panel',false,'top'],['Painel livre','panel',false,'perspective']] as const).map(([name,kind,mirror,view])=><Button key={name} size="sm" onClick={()=>onDraw({name,kind,mirror,centerSymmetry:['Para-brisa','Vigia','Capô','Porta-malas'].includes(name),points:[]},view)}>Desenhar {name.toLowerCase()}</Button>)}
  </div>:<div className="inspector-group inspector-group-content"><strong>{draft.name} · {draft.points.length} ponto(s)</strong>
   {['Para-brisa','Vigia','Capô','Porta-malas'].includes(draft.name)&&<label><input type="checkbox" checked={!!draft.centerSymmetry} onChange={e=>onDraft({...draft,centerSymmetry:e.target.checked,points:[]})}/>Simetria central</label>}
   {draft.centerSymmetry?<small>Simetria central ligada: desenhe uma metade. O primeiro ponto fica no centro; Enter completa o contorno espelhado.</small>:<label><input type="checkbox" checked={draft.mirror} onChange={e=>onDraft({...draft,mirror:e.target.checked})}/>Espelhar no outro lado</label>}
   <div className="design-line-actions"><Button size="sm" onClick={onFinish} disabled={draft.points.length<3}>Fechar contorno</Button><Button size="sm" disabled={!draft.points.length} onClick={()=>onDraft({...draft,points:draft.points.slice(0,-1)})}>Retirar último ponto</Button><Button size="sm" onClick={()=>onDraft(null)}>Cancelar desenho</Button></div>
  </div>}
  {!!loops.length&&<Field label="Contorno selecionado"><select aria-label="Contorno selecionado" value={selected} onChange={e=>onSelect(e.target.value)}><option value="">Selecione um contorno</option>{loops.map(l=><option key={l.id} value={l.id}>{l.name} · {l.kind==='window'?'vidro':'painel'}</option>)}</select></Field>}
  {active&&!draft&&<div className="inspector-group"><div className="inspector-group-content">
   <Field label="Nome do contorno"><Input aria-label="Nome do contorno" value={name} maxLength={80} onChange={e=>setName(e.target.value)} onBlur={()=>{if(name.trim()&&name!==active.name)update({name});}}/></Field>
   <label><input type="checkbox" checked={active.enabled} onChange={e=>update({enabled:e.target.checked})}/>Aplicar recorte</label>
   {!active.centerSymmetry&&<label><input type="checkbox" checked={active.mirror} onChange={e=>update({mirror:e.target.checked})}/>Espelhar contorno</label>}
   {active.kind==='panel'&&<label><input type="checkbox" checked={active.visible} onChange={e=>update({visible:e.target.checked})}/>Mostrar painel separado</label>}
   <Field label={active.kind==='window'?'Largura da vedação (mm)':'Largura da junta (mm)'}><Input type="number" aria-label="Largura do contorno" min="1" max={active.kind==='window'?35:30} step="1" value={active.width} onChange={e=>{const width=Number(e.target.value);if(width>=1&&width<=(active.kind==='window'?35:30))update({width});}}/></Field>
   <Field label={active.kind==='window'?'Rebaixo do vidro (mm)':'Profundidade do encaixe (mm)'}><Input type="number" aria-label="Profundidade do contorno" min={active.kind==='panel'?3:0} max="30" step="1" value={active.depth} onChange={e=>{const depth=Number(e.target.value);if(depth>=(active.kind==='panel'?3:0)&&depth<=30)update({depth});}}/></Field>
   <label><input type="checkbox" checked={!!active.cornerRadii} onChange={e=>e.target.checked?automaticRadius():update({cornerRadii:undefined})}/>Refino automático dos cantos</label>
   <Field label="Raio dos cantos selecionados (mm)"><Input aria-label="Raio dos cantos selecionados" type="number" min="0" max="1000" step="1" value={radius} onChange={e=>setRadius(e.target.value)}/></Field>
   <div className="design-line-actions"><Button size="sm" onClick={()=>setCorners(active.contour.knots.slice(0,-1).map((_,i)=>i))}>Selecionar todos os cantos</Button><Button size="sm" onClick={()=>setCorners([])}>Limpar seleção de cantos</Button></div>
   <div className="surface-corners">{active.contour.knots.slice(0,-1).map((_,i)=><label key={i}><input type="checkbox" aria-label={`Canto ${i+1}`} checked={corners.includes(i)} onChange={e=>setCorners(previous=>e.target.checked?[...previous,i]:previous.filter(k=>k!==i))}/>{i+1} · {active.cornerRadii?.[i]??0} mm</label>)}</div>
   <Button size="sm" disabled={!corners.length||!radius.trim()||!Number.isFinite(Number(radius))||Number(radius)<0||Number(radius)>1000} onClick={applyRadius}>Aplicar raio aos cantos</Button>
   <div className="design-line-actions"><Button size="sm" disabled={corners.length!==1||active.contour.knots.length>=40||!!active.centerSymmetry&&corners[0]===active.contour.knots.length-2} onClick={()=>editPoints(true)}>Inserir ponto após o canto</Button><Button size="sm" disabled={!corners.length||active.contour.knots.length-1-corners.length<3||!!active.centerSymmetry&&(corners.includes(0)||corners.includes(active.contour.knots.length-2))} onClick={()=>editPoints(false)}>Excluir pontos selecionados</Button></div>
   {cornerError&&<p role="alert">{cornerError}</p>}
   <small>Zero mantém o canto reto. Raios grandes são limitados pelo espaço entre pontos. Cantos espelhados acompanham a edição.</small>
   <p className="layer-description">Arraste os pontos no modelo para editar o desenho. Desativar o recorte restaura a chapa.</p>
   <div className="design-line-actions"><Button size="sm" onClick={automaticRadius}>Refinar contorno</Button><Button size="sm" onClick={()=>onChange(loops.filter(l=>l.id!==selected))}>Excluir contorno</Button></div>
   {active.kind==='panel'&&<small>Peça e encaixe são gerados sem apagar a autoria da carroceria. Articulação de portas e interior não fazem parte deste recorte.</small>}
  </div></div>}
 </div>;
}
