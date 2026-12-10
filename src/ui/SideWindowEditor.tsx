import type {ReactNode} from 'react';
import {Button,Field} from 'mothership-ds';
import {createSideWindows} from '../core/side-windows.ts';
import type {SideWindows} from '../core/side-windows.ts';
import type {Project} from '../core/project.ts';
import {useState} from 'react';
import {windowOutlines} from '../core/side-windows.ts';
import {autoSideWindows} from '../core/auto-windows.ts';
type Slider=(label:string,value:number,min:number,max:number,change:(v:number)=>void,step?:number,unit?:string)=>ReactNode;
interface Props{project:Project;change:(windows:SideWindows)=>void;slider:Slider;begin:()=>void;end:()=>void}
export function SideWindowEditor({project,change,slider,begin,end}:Props){
  const [warning,setWarning]=useState('');
  const w=project.sideWindows??createSideWindows(project),patch=(values:Partial<SideWindows>)=>{try{const next={...w,...values};windowOutlines(project,next);setWarning('');change(next);}catch(e){setWarning(e instanceof Error?e.message:String(e));}};
  const fit=(count?:1|2)=>{try{end();change(autoSideWindows(count?{...project,sideWindows:{...w,count}}:project));setWarning('');}catch(e){setWarning(e instanceof Error?e.message:String(e));}};
  return <div className="design-line-editor">
    <div className="panel-title"><h2>Janelas laterais e colunas</h2><span className="eyebrow">Micro</span></div>
    <p className="layer-description">O ajuste automático segue a cabine e prepara colunas, cantos e acabamento. Depois, use os pontos e alças no carro para retocar.</p>
    {warning&&<p role="alert">{warning} Ajuste os pontos ou restaure o contorno antes de reduzir a faixa.</p>}
    {!project.sideWindows&&<Button size="sm" variant="solid" onClick={()=>fit()}>Gerar janelas laterais</Button>}
    {project.sideWindows&&<label className="arch-toggle"><input type="checkbox" checked={w.enabled} onChange={e=>patch({enabled:e.target.checked})}/>Ativar janelas laterais</label>}
    <fieldset className="wheel-fields" disabled={!project.sideWindows||!w.enabled}>
      <Button size="sm" variant="solid" onClick={()=>fit()}>Ajustar automaticamente à cabine</Button>
      <small>Refaz o desenho pela forma atual da cabine. Desfazer recupera o contorno anterior.</small>
      <Field label="Divisão lateral"><select aria-label="Divisão lateral" value={w.count} onChange={e=>fit(Number(e.target.value) as 1|2)}><option value="2">Duas janelas · colunas A/B/C</option><option value="1">Janela única · colunas A/C</option></select></Field>


      <details className="inspector-group"><summary>Geração e colunas</summary><div className="inspector-group-content">
      <Button size="sm" onClick={()=>{end();patch({contours:undefined,corners:undefined});}}>Restaurar contornos das janelas</Button>
      <Field label="Faixa das janelas"><select aria-label="Faixa das janelas" value={w.band} onChange={e=>patch({band:e.target.value as SideWindows['band']})}>
        <option value="greenhouse">Greenhouse → Beltline · cabine</option><option value="lateral">Beltline → Shoulder · personalizada</option>
      </select></Field>

      <label className="arch-toggle"><input type="checkbox" checked={w.followCabin} onChange={e=>patch({followCabin:e.target.checked})}/>Acompanhar limites da cabine</label>
      <Button size="sm" onClick={()=>{end();patch({topInset:Math.max(.16,w.topInset),bottomInset:Math.max(.18,w.bottomInset),pillarA:Math.max(120,w.pillarA),pillarB:Math.max(80,w.pillarB),pillarC:Math.max(150,w.pillarC)});}}>Recuar janelas das bordas</Button>
      {!w.followCabin&&<>{slider('Início da faixa',w.start*100,3,Math.min(85,w.end*100-12),v=>patch({start:v/100}),.5,'%')}{slider('Fim da faixa',w.end*100,Math.max(15,w.start*100+12),97,v=>patch({end:v/100}),.5,'%')}</>}

      <details className="inspector-group"><summary>Dimensões da geração</summary><div className="inspector-group-content">{w.contours&&<small>O desenho atual usa loops. Restaure os contornos para usar estas dimensões.</small>}<fieldset className="wheel-fields" disabled={!!w.contours}>
        {slider('Largura da coluna A',w.pillarA,35,240,v=>patch({pillarA:v}))}
        {slider('Inclinação da coluna A',w.aRake,0,400,v=>patch({aRake:v}))}
        {w.count===2&&<>{slider('Largura da coluna B',w.pillarB,25,200,v=>patch({pillarB:v}))}{slider('Posição da coluna B',w.bPosition*100,25,75,v=>patch({bPosition:v/100}),1,'%')}</>}
        {slider('Largura da coluna C',w.pillarC,35,280,v=>patch({pillarC:v}))}
        {slider('Inclinação da coluna C',w.cRake,0,400,v=>patch({cRake:v}))}
        {slider('Margem superior',w.topInset*100,3,25,v=>patch({topInset:v/100}),1,'%')}
        {slider('Margem inferior',w.bottomInset*100,3,25,v=>patch({bottomInset:v/100}),1,'%')}
      </fieldset></div></details>
      </div></details>
      <details className="inspector-group"><summary>Acabamento do vidro</summary><div className="inspector-group-content">
      <Button size="sm" onClick={()=>{end();patch({flatness:1,recess:5,trimWidth:18});}}>Aplicar acabamento suave</Button>
        {slider('Moldura nominal',w.trimWidth,3,35,v=>patch({trimWidth:v}))}
        {slider('Rebaixo do vidro',w.recess??5,0,35,v=>patch({recess:v}))}
        {slider('Planificação do vidro',(w.flatness??1)*100,0,100,v=>patch({flatness:v/100}),1,'%')}
      </div></details>
      <details className="inspector-group"><summary>Materiais</summary><div className="inspector-group-content">
        <Field label="Cor do vidro"><input aria-label="Cor do vidro" type="color" value={w.glassColor} onFocus={begin} onBlur={end} onChange={e=>patch({glassColor:e.target.value})}/></Field>
        {slider('Opacidade do vidro',w.opacity*100,8,100,v=>patch({opacity:v/100}),1,'%')}
        {slider('Rugosidade do vidro',w.roughness*100,2,80,v=>patch({roughness:v/100}),1,'%')}
        <Field label="Cor da moldura"><input aria-label="Cor da moldura" type="color" value={w.trimColor} onFocus={begin} onBlur={end} onChange={e=>patch({trimColor:e.target.value})}/></Field>
        <Field label="Acabamento das colunas"><select aria-label="Acabamento das colunas" value={w.pillarFinish} onChange={e=>patch({pillarFinish:e.target.value as SideWindows['pillarFinish']})}><option value="paint">Pintura da carroceria</option><option value="black">Preto</option></select></Field>
        <small>Vidro, moldura e colunas têm materiais independentes, preservados na exportação.</small>
      </div></details>
    </fieldset>
    <p className="layer-description">Colunas ficam entre os contornos. Vidro e moldura têm superfícies e acabamento próprios.</p>
  </div>;
}
