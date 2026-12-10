import type { Project, Section, ProfilePointId } from '../core/project.ts';
import {Button} from 'mothership-ds';
const lines: {id:ProfilePointId;label:string;description:string;index:number}[]=[
  {id:'roof-center',label:'Silhouette',description:'Define o perfil superior da carroceria por pontos e alças, da frente à traseira. Influência 100% faz a borda da cabine acompanhar o perfil; 0% concentra o efeito no centro. Desative o arraste guiado para mover também na horizontal. A cintura continua independente e limita a descida do teto.',index:0},
  {id:'shoulder',label:'Beltline · base do greenhouse',description:'Borda inferior do greenhouse. Define a cintura e a transição entre a cabine e a lateral da carroceria.',index:2},
  {id:'widest',label:'Shoulder line',description:'Ombro e limite de integração dos para-lamas. Pode subir acima do capô central, independente da cintura.',index:3},
  {id:'underbody',label:'Assoalho',description:'Linha inferior lateral e arco de fechamento junto ao piso.',index:5},
  {id:'rocker',label:'Rocker',description:'Altura e recuo da região inferior lateral.',index:4},
  {id:'roof-edge',label:'Greenhouse',description:'Borda superior da cabine e transição lateral do teto.',index:1},
];
interface Props {localControls?:boolean;project:Project;selected:string;begin:()=>void;end:()=>void;active:ProfilePointId;onBatch:(sections:Section[])=>void;onEndFlow:(flow:Project['endFlow'])=>void;}
export function DesignLineEditor({project,selected,begin,end,active,onBatch,onEndFlow,localControls=true}:Props) {
  const line=lines.find(l=>l.id===active)!;
  const section=project.sections.find(s=>s.id===selected)??project.sections[0];
  const control=section.profileControls.find(c=>c.id===active)!;
  function update(id:string,values:Partial<typeof control>) {
    const ids=[id];
    onBatch(project.sections.map(s=>ids.includes(s.id)?{...s,profileControls:s.profileControls.map(c=>c.id===active?{...c,...values}:c)}:s));
  }
  return <div className="design-line-editor">
    <div className="design-line-heading"><strong>Linha de design · loop</strong><strong>{line.label}</strong></div>
    <details className="editor-help"><summary>Sobre esta linha</summary><p>{line.description}</p></details>
    <p className="layer-description">Edite a linha no canvas, incluindo seus trechos frontal e traseiro. As junções lateral/extremidade também se movem em X pelo gizmo, sem abrir a malha. Ative Bézier para mostrar as alças do ponto selecionado ou da linha.</p>
    {localControls&&<details className="inspector-group" open><summary>Integração dos fechamentos</summary><div className="design-line-values">
      <p className="layer-description">Propaga as variações entre os arcos das linhas de design, reduzindo as faixas achatadas entre elas. As linhas e junções preservam sua posição.</p>
      <Button size="sm" onClick={()=>{end();onEndFlow({front:1,rear:1});}}>Integrar fechamentos às linhas</Button>
      {(['front','rear'] as const).map(side=><label key={side}>Integração {side==='front'?'dianteira':'traseira'} · {Math.round((project.endFlow?.[side]??0)*100)}%<input aria-label={`Integração ${side==='front'?'dianteira':'traseira'}`} type="range" min="0" max="1" step=".05" value={project.endFlow?.[side]??0} onPointerDown={begin} onPointerUp={end} onChange={e=>onEndFlow({...project.endFlow,[side]:Number(e.target.value)})}/></label>)}
    </div></details>}
    {localControls&&active==='roof-center'&&<details className="inspector-group"><summary>Forma transversal do teto</summary><div className="design-line-values">
      <label>Influência transversal · {Math.round((control.roofInfluence??0)*100)}%<input aria-label="Influência transversal do teto" type="range" min="0" max="1" step=".05" value={control.roofInfluence??0} onPointerDown={begin} onPointerUp={end} onChange={e=>update(section.id,{roofInfluence:Number(e.target.value)})}/></label>
      <label>Abaulamento central (mm)<input aria-label="Abaulamento central" type="number" min="-200" max="200" step="5" value={control.crown??0} onFocus={begin} onBlur={end} onChange={e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&v>=-200&&v<=200)update(section.id,{crown:v});}}/></label>
      <label><input type="checkbox" checked={control.crease} onChange={e=>update(section.id,{crease:e.target.checked})}/>Vinco central</label>
    </div></details>}
    {localControls&&<div className="design-line-values"><span>{section.name} · ajustes do loop ativo</span>{([{key:'dy',label:'Altura Δ',min:-300,max:300,step:10},...(active==='roof-center'?[]:[{key:'dz',label:'Recuo Δ',min:-300,max:300,step:10}]),{key:'tension',label:'Tensão',min:-1,max:1,step:.05}] as const).map(field=><label key={field.key}>{field.label}<input type="number" aria-label={`${line.label}: ${field.label}`} value={control[field.key as 'dy'|'dz'|'tension']} min={field.min} max={field.max} step={field.step} onFocus={begin} onBlur={end} onChange={e=>{const value=Number(e.target.value);if(Number.isFinite(value)&&value>=field.min&&value<=field.max)update(section.id,{[field.key]:value,...(field.key==='tension'?{crease:false}:{})});}}/></label>)}</div>}
    {localControls&&project.surfaceTreatments?.[active]&&<p className="layer-description">O tratamento da linha está ativo. A tensão local volta a definir a transição ao escolher Usar refino local do perfil no Micro.</p>}
  </div>;
}
