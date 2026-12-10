import { Button } from 'mothership-ds';
import type { Project, CharacterLine } from '../core/project.ts';
interface Props {project:Project;change:(lines:CharacterLine[])=>void;begin:()=>void;end:()=>void;selected:string;onSelected:(id:string)=>void}
export function CharacterLines({project,change,begin,end,selected,onSelected}:Props){
  const lines=project.characterLines,line=lines.find(l=>l.id===selected)??lines[0];
  const update=(values:Partial<CharacterLine>)=>change(lines.map(l=>l.id===line.id?{...l,...values}:l));
  return <div className="design-line-editor"><strong>Character Lines · relevos e rebaixos</strong>
    <p>Linhas independentes na lateral. Relevo positivo projeta a superfície; negativo cria um rebaixo. A faixa das caixas de roda preserva seu formato próprio.</p>
    <Button size="sm" disabled={lines.length>=16} onClick={()=>{const id=crypto.randomUUID();change([...lines,{id,name:`Character ${lines.length+1}`,enabled:true,depth:25,influence:160,continuity:.5,points:project.sections.map(s=>({t:s.t,height:project.floor+(s.shoulder-project.floor)*.8}))}]);onSelected(id);}}>+ Nova Character Line</Button>
    {line&&<div className="design-line-values"><select aria-label="Character line" value={line.id} onChange={e=>onSelected(e.target.value)}>{lines.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select>
      <label>Nome<input value={line.name} maxLength={80} onFocus={begin} onBlur={end} onChange={e=>{if(e.target.value.trim())update({name:e.target.value});}}/></label>
      <label><input type="checkbox" checked={line.enabled} onChange={e=>update({enabled:e.target.checked})}/>Ativa</label>
      {([{key:'depth',label:'Relevo / rebaixo (mm)',min:-100,max:100,step:5},{key:'influence',label:'Largura de influência (mm)',min:30,max:600,step:10},{key:'continuity',label:'Suavidade / continuidade',min:0,max:1,step:.05}] as const).map(f=><label key={f.key}>{f.label}<input type="number" min={f.min} max={f.max} step={f.step} value={line[f.key]} onFocus={begin} onBlur={end} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>=f.min&&n<=f.max)update({[f.key]:n});}}/></label>)}
      <details className="inspector-group" open><summary>Surface Flow · relações entre linhas</summary>
        <p className="layer-description">Esta linha pode acompanhar uma principal, mantendo ajustes locais por Bézier. A influência fica limitada à região escolhida. Ciclos são bloqueados.</p>
        <label>Linha principal<select aria-label="Linha principal do Flow" value={line.flow?.source??''} onChange={e=>update({flow:e.target.value?{source:e.target.value,mode:'parallel',strength:1,offset:-80,start:0,end:1}:undefined})}><option value="">Independente</option>{lines.filter(l=>l.id!==line.id).map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
        {line.flow&&<><label>Relação<select aria-label="Relação do Flow" value={line.flow.mode} onChange={e=>update({flow:{...line.flow!,mode:e.target.value as 'parallel'|'converge'|'diverge'}})}><option value="parallel">Paralelismo</option><option value="converge">Convergência</option><option value="diverge">Divergência</option></select></label>
        {([{key:'offset',label:'Distância do Flow (mm)',min:-600,max:600,step:5},{key:'strength',label:'Influência do Flow',min:0,max:1,step:.05},{key:'start',label:'Início do Flow',min:0,max:Math.min(.9,line.flow.end-.1),step:.01},{key:'end',label:'Fim do Flow',min:Math.max(.1,line.flow.start+.1),max:1,step:.01}] as const).map(f=><label key={f.key}>{f.label}<input aria-label={f.label} type="number" value={line.flow![f.key]} min={f.min} max={f.max} step={f.step} onFocus={begin} onBlur={end} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>=f.min&&n<=f.max)update({flow:{...line.flow!,[f.key]:n}});}}/></label>)}</>}
      </details>
      <Button size="sm" onClick={()=>change(lines.filter(l=>l.id!==line.id).map(l=>l.flow?.source===line.id?{...l,flow:undefined}:l))}>Excluir Character Line</Button>
    </div>}
  </div>;
}
