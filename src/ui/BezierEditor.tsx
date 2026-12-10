import { useEffect, useRef, useState } from 'react';
import { Button } from 'mothership-ds';
import type { PointerEvent } from 'react';
import { evaluateBezier, resizeBezier } from '../core/bezier.ts';
import type { BezierCurve, Vec2 } from '../core/bezier.ts';
export interface BezierPath {id:string;curve:BezierCurve;base:(u:number)=>Vec2}
interface Props {paths:BezierPath[];change:(curves:BezierCurve[])=>void;begin:()=>void;end:()=>void;label:string;verticalOnly?:boolean;minSpan?:[number,number];padding?:[number,number];lockFirst?:boolean;lockLast?:boolean;frame?:string;axisLabels?:[string,string];hint?:string}
export function BezierEditor({paths,change,begin,end,label,verticalOnly=false,minSpan=[400,600],padding=[150,200],lockFirst=false,lockLast=false,frame='',axisLabels,hint}:Props){
  const [handleMode,setHandleMode]=useState<'aligned'|'free'>('aligned');
  const [modifiers,setModifiers]=useState({alt:false,shift:false,ctrl:false});
  const [expanded,setExpanded]=useState(false);
  const [selected,setSelected]=useState<string[]>([]),[handles,setHandles]=useState(true);
  const drag=useRef<{x:number;y:number;paths:BezierPath[];ids:string[];primary:string;lastX?:number;lastY?:number;handle?:{path:number;knot:number;side:'incoming'|'outgoing'}}|null>(null);
  const key=(p:number,k:number)=>`${paths[p].id}:${k}`;
  const samples=paths.flatMap(path=>Array.from({length:41},(_,i)=>{const u=i/40,b=path.base(u),v=evaluateBezier(path.curve,u);return [b[0]+v[0],b[1]+v[1]] as Vec2;}));
  // Escala estável durante o gesto evita deriva e saltos ao arrastar.
  const frameKey=useRef('');
  const bounds=useRef({loX:0,hiX:1,loY:0,hiY:1});
  const frameId=label+paths.map(p=>p.id).join('|')+frame;
  if(!drag.current&&frameKey.current!==frameId){frameKey.current=frameId;const xs=samples.map(v=>v[1]),ys=samples.map(v=>v[0]);bounds.current={loX:Math.min(...xs)-padding[0],hiX:Math.max(...xs)+padding[0],loY:Math.min(...ys)-padding[1],hiY:Math.max(...ys)+padding[1]};}
  const box=bounds.current,spanX=Math.max(minSpan[0],box.hiX-box.loX),spanY=Math.max(minSpan[1],box.hiY-box.loY);
  const screen=(point:Vec2):Vec2=>[20+(point[1]-box.loX)/spanX*600,280-(point[0]-box.loY)/spanY*260];
  const world=(path:BezierPath,u:number,v:Vec2):Vec2=>{const base=path.base(u);return screen([base[0]+v[0],base[1]+v[1]]);};
  function start(e:PointerEvent<SVGCircleElement>,p:number,k:number,side?:'incoming'|'outgoing'){
    e.preventDefault();e.stopPropagation();root.current?.focus({preventScroll:true});const id=key(p,k);
    const ids=side?[id]:e.shiftKey?(selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]):selected.includes(id)?selected:[id];
    setSelected(ids.includes(id)?[...ids.filter(value=>value!==id),id]:ids);if(!ids.includes(id)||!side&&(lockFirst&&k===0||lockLast&&k===paths[p].curve.knots.length-1))return;
    if(side&&(e.ctrlKey||e.metaKey)){
      begin();change(paths.map((path,index)=>({...path.curve,knots:path.curve.knots.map((knot,j)=>index===p&&j===k?{...knot,[side]:[...knot.value]}:knot)})));end();return;
    }
    begin();drag.current={x:e.clientX,y:e.clientY,paths,ids,primary:id,handle:side?{path:p,knot:k,side}:undefined};e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const d=drag.current;if(!d)return;d.lastX=e.clientX;d.lastY=e.clientY;const rect=e.currentTarget.getBoundingClientRect();
    let dy=-(e.clientY-d.y)/rect.height*300/260*spanY,dz=verticalOnly?0:(e.clientX-d.x)/rect.width*640/600*spanX;
    if(e.shiftKey){if(Math.abs(dy)>Math.abs(dz))dz=0;else dy=0;}
    const ids=(e.ctrlKey||e.metaKey)&&!d.handle?[d.primary]:d.ids;
    const targets=d.paths.flatMap((path,p)=>path.curve.knots.flatMap((knot,k)=>ids.includes(key(p,k))?[knot]:[]));
    if(!d.handle)for(const k of targets){dy=Math.max(-900-k.value[0],Math.min(900-k.value[0],dy));dz=Math.max(-900-k.value[1],Math.min(900-k.value[1],dz));}
    const curves=d.paths.map((path,p)=>({...path.curve,knots:path.curve.knots.map((knot,k)=>{
      const copy=structuredClone(knot),h=d.handle;
      if(h){if(h.path===p&&h.knot===k){
        copy[h.side]=[Math.max(-1000,Math.min(1000,knot[h.side][0]+dy)),Math.max(-1000,Math.min(1000,knot[h.side][1]+dz))];
        if(handleMode==='aligned'&&!e.altKey){
          const opposite=h.side==='incoming'?'outgoing':'incoming';
          const before=knot.u-(path.curve.knots[k-1]?.u??knot.u),after=(path.curve.knots[k+1]?.u??knot.u)-knot.u;
          if(before>0&&after>0){
            const amount=h.side==='incoming'?after/before:before/after;
            const activeU=h.side==='incoming'?knot.u-before/3:knot.u+after/3;
            const oppositeU=h.side==='incoming'?knot.u+after/3:knot.u-before/3;
            const center=path.base(knot.u),activeBase=path.base(activeU),otherBase=path.base(oppositeU);
            copy[opposite]=[0,1].map(j=>Math.max(-1000,Math.min(1000,center[j]+knot.value[j]-amount*(activeBase[j]+copy[h.side][j]-center[j]-knot.value[j])-otherBase[j]))) as Vec2;
          }
        }
      }return copy;}
      if(!ids.includes(key(p,k))||lockFirst&&k===0||lockLast&&k===path.curve.knots.length-1)return copy;
      for(const field of ['value','incoming','outgoing'] as const)copy[field]=[knot[field][0]+dy,knot[field][1]+dz];return copy;
    })}));change(curves);
  }
  function stop(){if(drag.current){drag.current=null;end();}}
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const keys=(e:KeyboardEvent)=>{
      if(!drag.current&&!root.current?.contains(document.activeElement))return;
      if(!['Alt','Shift','Control','Meta','Escape'].includes(e.key))return;
      if(e.key==='Escape'&&drag.current){change(drag.current.paths.map(path=>path.curve));stop();return;}
      if(drag.current)e.preventDefault();
      setModifiers({alt:e.altKey,shift:e.shiftKey,ctrl:e.ctrlKey||e.metaKey});
      const d=drag.current,svg=root.current?.querySelector('svg');
      if(d&&svg)move({currentTarget:svg,clientX:d.lastX??d.x,clientY:d.lastY??d.y,altKey:e.altKey,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,metaKey:e.metaKey} as PointerEvent<SVGSVGElement>);
    };
    const blur=()=>{setModifiers({alt:false,shift:false,ctrl:false});stop();};
    window.addEventListener('keydown',keys);window.addEventListener('keyup',keys);window.addEventListener('blur',blur);
    return()=>{window.removeEventListener('keydown',keys);window.removeEventListener('keyup',keys);window.removeEventListener('blur',blur);};
  });
  const density=Math.max(...paths.map(p=>p.curve.density));
  return <div ref={root} tabIndex={-1} className={`bezier-editor${expanded?' bezier-editor-expanded':''}`} role={expanded?'dialog':undefined} aria-label={expanded?label:undefined} aria-modal={expanded?true:undefined} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(drag.current){change(drag.current.paths.map(path=>path.curve));stop();}else setExpanded(false);}}}>
    <div className="bezier-heading"><strong>{expanded?label:'Curva Bézier'}</strong><Button size="sm" onClick={()=>{stop();setExpanded(v=>!v);}}>{expanded?'Concluir':'Ampliar editor'}</Button></div>
    <label className="bezier-density">Pontos intermediários · nível {density}/2<input aria-label={`${label}: densidade`} type="range" min="0" max="2" step="1" value={density} onPointerDown={begin} onPointerUp={end} onKeyDown={begin} onKeyUp={end} onBlur={end} onChange={e=>{change(paths.map(path=>resizeBezier(path.curve,Number(e.target.value))));setSelected([]);}}/></label>
    <div className="design-line-actions"><Button size="sm" onClick={()=>setSelected(paths.flatMap((p,i)=>p.curve.knots.map((_,k)=>key(i,k))))}>Selecionar todos</Button><Button size="sm" onClick={()=>setSelected([])}>Limpar seleção</Button></div>
    <label className="bezier-density">Alças<select aria-label={`${label}: modo das alças`} value={handleMode} onChange={e=>setHandleMode(e.target.value as typeof handleMode)}><option value="aligned">Alinhadas</option><option value="free">Independentes</option></select></label>
    <span className="bezier-modifiers" role="status">{modifiers.alt?'Alt · alça independente':modifiers.ctrl?'Ctrl · ponto isolado':modifiers.shift?'Shift · restringir eixo':`Modo: ${handleMode==='aligned'?'alças alinhadas':'alças independentes'}`}</span>
    <label className="arch-toggle"><input type="checkbox" checked={handles} onChange={e=>setHandles(e.target.checked)}/>Mostrar alças Bézier</label>
    <span className="design-line-selection">{selected.length} ponto(s) · {paths.reduce((sum,p)=>sum+p.curve.knots.length,0)} controles</span>
    {hint&&<p>{hint}</p>}
    <svg viewBox="0 0 640 300" preserveAspectRatio="none" aria-label={label} onPointerMove={move} onPointerUp={stop} onPointerCancel={()=>{if(drag.current)change(drag.current.paths.map(path=>path.curve));stop();}} onLostPointerCapture={stop}>
      {axisLabels&&<g pointerEvents="none" fill="#aebcc9" fontSize="11"><path d="M20 20V280H620" fill="none" stroke="#6f8294" strokeOpacity=".45"/><text x="320" y="297" textAnchor="middle">{axisLabels[0]}</text><text x="24" y="16">{axisLabels[1]}</text></g>}
      {paths.map((path,p)=><g key={path.id}>
        <polyline points={Array.from({length:97},(_,i)=>world(path,i/96,evaluateBezier(path.curve,i/96)).join(',')).join(' ')} fill="none" stroke="#ffc66e" strokeWidth="2"/>
        {path.curve.knots.map((knot,k)=>{const point=world(path,knot.u,knot.value),isSelected=selected.includes(key(p,k));return <g key={k}>
          {handles&&isSelected&&selected.at(-1)===key(p,k)&&(['incoming','outgoing'] as const).map(side=>{
            if(side==='incoming'&&k===0||side==='outgoing'&&k===path.curve.knots.length-1)return null;
            const u=side==='incoming'?knot.u-(knot.u-path.curve.knots[k-1].u)/3:knot.u+(path.curve.knots[k+1].u-knot.u)/3;
            const h=world(path,u,knot[side]);return <g key={side} data-bezier-handle={side}><line x1={point[0]} y1={point[1]} x2={h[0]} y2={h[1]} stroke="#a8f0c2" strokeDasharray="4 3"/><circle cx={h[0]} cy={h[1]} r="6" fill="#a8f0c2" stroke="#10171d" strokeWidth="2" data-bezier-handle={`${p}-${k}-${side}`} onPointerDown={e=>start(e,p,k,side)}><title>Alça Bézier {side==='incoming'?'de entrada':'de saída'}</title></circle></g>;
          })}
          <circle cx={point[0]} cy={point[1]} data-bezier-point={`${p}-${k}`} r={isSelected?8:6} stroke="#10171d" strokeWidth="2" fill={isSelected?'#fff':'#ffc66e'} onPointerDown={e=>start(e,p,k)}><title>Shift + clique para selecionar · arraste para mover</title></circle>
        </g>;})}
      </g>)}
    </svg><p>Shift + clique seleciona vários. Arraste um ponto selecionado para mover o conjunto. Alt: liberar alça · Shift durante arraste: eixo · Ctrl: ponto isolado · Ctrl + clique na alça: retrair · Esc: cancelar. Reduzir densidade simplifica detalhes.</p>
  </div>;
}
