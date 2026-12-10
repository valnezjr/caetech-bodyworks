import {useRef,useState} from 'react';
import {Button} from 'mothership-ds';
import {editWindowCorner,windowOutlines} from '../core/side-windows.ts';
import type {Project} from '../core/project.ts';
import type {SideWindows} from '../core/side-windows.ts';
export function WindowPointsEditor({project,w,change,begin,end}:{project:Project;w:SideWindows;change:(w:SideWindows)=>void;begin:()=>void;end:()=>void}){
  const [selected,setSelected]=useState({pane:0,corner:0}),drag=useRef<{pane:number;corner:number}|null>(null);
  const outlines=windowOutlines(project,w),base=windowOutlines(project,{...w,corners:undefined}),pane=Math.min(selected.pane,outlines.length-1),corner=selected.corner,q=w.corners?.[String(pane)]?.[corner]??[0,0];
  const set=(offset:[number,number],at={pane,corner})=>change(editWindowCorner(project,w,at.pane,at.corner,offset));
  return <details className="inspector-group" open><summary>Pontos das janelas</summary><div className="inspector-group-content window-points">
    <p className="layer-description">Arraste os pontos do desenho lateral. Os dois lados acompanham o ajuste; limites preservam a moldura e a coluna B.</p>
    <svg role="group" aria-label="Ajuste fino do contorno das janelas" viewBox="0 0 300 160" preserveAspectRatio="none" style={{width:'100%',height:160,touchAction:'none',background:'#171d21',border:'1px solid #59636a',borderRadius:6}}
      onPointerMove={e=>{const hit=drag.current;if(!hit)return;const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*300,y=(e.clientY-r.top)/r.height*160;set([(x-16)/268-base[hit.pane][hit.corner][0],(y-16)/128-base[hit.pane][hit.corner][1]],hit);}}
      onPointerUp={e=>{if(drag.current){drag.current=null;end();e.currentTarget.releasePointerCapture(e.pointerId);}}} onPointerCancel={()=>{drag.current=null;end();}}>
      <rect x="16" y="16" width="268" height="128" fill="none" stroke="#59636a" strokeDasharray="4 4"/>
      {outlines.map((poly,i)=><g key={i}><polygon points={poly.map(q=>`${16+q[0]*268},${16+q[1]*128}`).join(' ')} fill="#405e70" stroke="#8cdaff" strokeWidth="2"/>{poly.map((q,j)=><circle key={j} data-testid={`window-point-${i}-${j}`} cx={16+q[0]*268} cy={16+q[1]*128} r={selected.pane===i&&corner===j?7:5} fill="#ffca75" stroke="#111" strokeWidth="2" style={{cursor:'move'}} onPointerDown={e=>{e.preventDefault();begin();drag.current={pane:i,corner:j};setSelected(drag.current);e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId);}}/>)}</g>)}
    </svg>
    <label>Ponto selecionado<select aria-label="Ponto da janela" value={`${pane}-${corner}`} onChange={e=>{const [pane,corner]=e.target.value.split('-').map(Number);setSelected({pane,corner});}}>{outlines.flatMap((_,i)=>[0,1,2,3].map(j=><option key={`${i}-${j}`} value={`${i}-${j}`}>Janela {i+1} · ponto {j+1}</option>))}</select></label>
    <label>Ajuste longitudinal (%)<input aria-label="Ajuste longitudinal do ponto" type="number" min="-20" max="20" step=".5" value={+(q[0]*100).toFixed(2)} onFocus={begin} onBlur={end} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))set([n/100,q[1]]);}}/></label>
    <label>Ajuste vertical na faixa (%)<input aria-label="Ajuste vertical do ponto" type="number" min="-20" max="20" step=".5" value={+(q[1]*100).toFixed(2)} onFocus={begin} onBlur={end} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))set([q[0],n/100]);}}/></label>
    <Button size="sm" onClick={()=>{end();change({...w,corners:undefined});}}>Restaurar contornos das janelas</Button>
  </div></details>;
}
