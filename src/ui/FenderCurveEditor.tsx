import {useState} from 'react';
import {Button,Field} from 'mothership-ds';
import {BezierEditor} from './BezierEditor.tsx';
import {defaultFenderContour,defaultFenderProfile,normalizeFenderContour,normalizeFenderProfile} from '../core/fender-curves.ts';
import {fenderGuidePoint} from '../core/wheel-design.ts';
import type {WheelDesign} from '../core/wheel-design.ts';
interface Props {design:WheelDesign;axle:string;section:number;selectSection:(index:number)=>void;change:(values:Partial<WheelDesign['fender']>)=>void;begin:()=>void;end:()=>void}
export function FenderCurveEditor({design,axle,section,selectSection,change,begin,end}:Props){
  const [mode,setMode]=useState<'profile'|'contour'|'local'>('profile'),f=design.fender,index=Math.min(section,f.sections.length-1),local=f.sections[index],preserve=f.preserveRim!==false;
  const global=f.profileBezier??defaultFenderProfile(f),curve=mode==='contour'?f.contourBezier??defaultFenderContour():mode==='local'?local.profileBezier??global:global;
  const label=mode==='contour'?'Contorno externo Bézier':mode==='local'?'Perfil Bézier da seção':'Perfil Bézier global';
  const setLocal=(value:typeof local.profileBezier)=>change({sections:f.sections.map((s,i)=>i===index?{...s,profileBezier:value}:s)});
  const selectNear=(u:number)=>selectSection(f.sections.reduce((best,s,i)=>Math.abs(s.u-u)<Math.abs(f.sections[best].u-u)?i:best,0));
  return <div className="fender-curves" aria-label="Refino Bézier do alargador">
    <div className="design-line-actions" role="group" aria-label="Curva do alargador">
      <Button size="sm" aria-pressed={mode==='profile'} onClick={()=>setMode('profile')}>Perfil global</Button>
      <Button size="sm" aria-pressed={mode==='contour'} onClick={()=>setMode('contour')}>Contorno externo</Button>
      <Button size="sm" aria-pressed={mode==='local'} onClick={()=>setMode('local')}>Seções locais</Button>
    </div>
    {mode==='contour'?<p className="layer-description">Vista lateral: mova pontos e alças para ajustar o contorno solicitado. A borda da roda fica no lugar; o assentamento continua limitado à chapa disponível.</p>:<>
      <p className="layer-description">Horizontal: da borda da roda até o encaixe (0–100%). Vertical: volume relativo à projeção (0–135%). Arraste os pontos e as alças para mudar a transição.</p>
      <label className="arch-toggle"><input type="checkbox" checked={preserve} onChange={e=>{
        const pin=e.target.checked;change({preserveRim:pin,...(f.profileBezier?{profileBezier:normalizeFenderProfile(f.profileBezier,pin)}:{}),sections:f.sections.map(s=>({...s,...(s.profileBezier?{profileBezier:normalizeFenderProfile(s.profileBezier,pin)}:{})}))});
      }}/>Preservar borda junto à roda</label>
    </>}
    {mode==='local'&&<>
      <div className="design-line-actions" role="group" aria-label="Região do perfil">
        <Button size="sm" onClick={()=>selectNear(0)}>Seção frontal</Button><Button size="sm" onClick={()=>selectNear(.5)}>Seção superior</Button><Button size="sm" onClick={()=>selectNear(1)}>Seção traseira</Button>
      </div>
      <Field label="Seção Bézier"><select aria-label="Seção Bézier" value={index} onChange={e=>selectSection(Number(e.target.value))}>{f.sections.map((s,i)=><option key={i} value={i}>Seção {i+1} · {Math.round(s.u*180)}°{s.profileBezier?' · própria':''}</option>)}</select></Field>
      <p className="layer-description">{local.profileBezier?'Perfil próprio nesta seção; a transição para as vizinhas é gradual.':'Herdando o perfil global. O primeiro ajuste cria uma curva própria nesta seção.'}</p>
      <Button size="sm" disabled={!local.profileBezier} onClick={()=>setLocal(undefined)}>Herdar perfil global</Button>
    </>}
    <BezierEditor key={`${axle}-${mode}-${mode==='local'?index:''}`} label={label}
      paths={[{id:`fender-${axle}-${mode}-${mode==='local'?index:''}`,curve,base:u=>mode==='contour'?(()=>{const p=fenderGuidePoint(design,u);return [p[1],p[0]];})():[0,u*100]}]}
      axisLabels={mode==='contour'?['Comprimento (mm)','Altura (mm)']:['Da borda da roda ao encaixe (%)','Volume relativo (%)']} hint={mode==='contour'?'Contorno solicitado; a faixa externa respeita o espaço na chapa.':`Esquerda: roda · direita: encaixe. ${preserve?'A borda da roda está preservada.':'A borda da roda está destravada.'}`}
      verticalOnly={mode!=='contour'} lockFirst={mode!=='contour'&&preserve} lockLast={mode!=='contour'}
      minSpan={mode==='contour'?[400,300]:[130,165]} padding={mode==='contour'?[70,80]:[15,15]}
      frame={`${f.width}-${f.height}-${f.style}`} begin={begin} end={end} change={curves=>{
        if(mode==='contour')change({contourBezier:normalizeFenderContour(curves[0])});
        else {const profile=normalizeFenderProfile(curves[0],preserve);if(mode==='local')setLocal(profile);else change({profileBezier:profile});}
      }}/>
    {mode==='contour'?<Button size="sm" disabled={!f.contourBezier} onClick={()=>change({contourBezier:undefined})}>Restaurar contorno</Button>:
      mode==='profile'?<Button size="sm" disabled={!f.profileBezier} onClick={()=>change({profileBezier:undefined})}>Usar perfil do preset</Button>:null}
    <label className="bezier-density">Início do assentamento · {Math.round((f.joinStart??.6)*100)}%
      <input type="range" aria-label="Início do assentamento" min="35" max="85" step="1" value={(f.joinStart??.6)*100} onPointerDown={begin} onPointerUp={end} onKeyDown={begin} onKeyUp={end} onBlur={end} onChange={e=>change({joinStart:Number(e.target.value)/100})}/>
    </label>
    <p className="layer-description">O ajuste é espelhado entre os lados deste eixo. Copiar para outro eixo continua sendo uma cópia independente.</p>
  </div>;
}
