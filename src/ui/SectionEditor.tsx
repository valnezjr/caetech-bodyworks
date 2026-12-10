import { BezierEditor } from './BezierEditor.tsx';
import { emptyCurve } from '../core/bezier.ts';
import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { interpolateProfileSegment, sectionPoints, sectionProfile } from '../core/geometry.ts';
import type { Project, Section, ProfilePointId } from '../core/project.ts';

interface Props { project:Project; section:Section; onChange:(patch:Partial<Section>)=>void; onBegin:()=>void; onEnd:()=>void; micro?:boolean; onPointSelect?:(id:ProfilePointId)=>void }
const ids:ProfilePointId[]=['roof-center','roof-edge','shoulder','widest','rocker','underbody'];
export function SectionEditor({project,section,onChange,onBegin,onEnd,micro=false,onPointSelect}:Props) {
  const [selectedPoints,setSelectedPoints]=useState<ProfilePointId[]>([]);
  const dragging=useRef<{id:ProfilePointId;x:number;y:number;dy:number;dz:number;section:Section;ids:ProfilePointId[]}|null>(null);
  const profile=sectionPoints(project,section),points=sectionProfile(project,section).map(([,y,z])=>`${z*.1},${250-y*.1}`).join(' ');
  function start(e:PointerEvent<SVGCircleElement>,id:ProfilePointId) {
    e.preventDefault(); e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId);
    const original=section.profileControls.find(control=>control.id===id)!;
    const selection=e.shiftKey?(selectedPoints.includes(id)?selectedPoints.filter(p=>p!==id):[...selectedPoints,id]):selectedPoints.includes(id)?selectedPoints:[id];
    setSelectedPoints(selection);if(!selection.includes(id))return;
    dragging.current={ids:selection,id,x:e.clientX,y:e.clientY,dy:original.dy,dz:original.dz,section};if(micro)onPointSelect?.(id); onBegin();
  }
  function move(e:PointerEvent<SVGSVGElement>) {
    if (!dragging.current) return;
    const drag=dragging.current;
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
    const rect=e.currentTarget.getBoundingClientRect(),dy=-(e.clientY-drag.y)/rect.height*2800,dz=(e.clientX-drag.x)/rect.width*3200;
    if(!micro) {
      const original=drag.section;
      if(drag.id==='roof-edge')onChange({roof:Math.round(clamp(original.roof+dy,Math.max(project.floor+150,original.shoulder+40),2400)),roofRatio:clamp(original.roofRatio+dz/(original.width/2),.3,.95)});
      else onChange({width:Math.round(clamp(original.width+dz/.94*2,300,2600)),shoulder:Math.round(clamp(original.shoulder+dy,project.floor+60,original.roof-40))});
      return;
    }
    let moveY=dy,moveZ=dz;
    for(const c of drag.section.profileControls.filter(c=>drag.ids.includes(c.id))){moveY=Math.max(-300-c.dy,Math.min(300-c.dy,moveY));if(c.id!=='roof-center')moveZ=Math.max(-300-c.dz,Math.min(300-c.dz,moveZ));}
    const profileControls=drag.section.profileControls.map(control=>drag.ids.includes(control.id)?{...control,dy:Math.round(control.dy+moveY),dz:control.id==='roof-center'?0:Math.round(control.dz+moveZ)}:control);
    onChange({profileControls});
  }
  function end() { if (dragging.current) { dragging.current=null; onEnd(); } }
  return <div className="section-preview">
    <svg viewBox="-160 -20 320 280" aria-label={`Perfil transversal de ${section.name}`} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <path d="M 0 -20 V 260 M -160 250 H 160" className="profile-axis" />
      <polygon points={points} className="profile-body" />
      {micro?ids.map((id,i)=>{const [,y,z]=profile[i];return <circle key={id} cx={z*.1} cy={250-y*.1} r="7" className={`profile-handle micro-handle${selectedPoints.includes(id)?' selected-profile-point':''}`} onPointerDown={e=>start(e,id)}><title>Arraste para ajustar {id}</title></circle>;}):<>
        <circle cx={section.width/2*section.roofRatio*.1} cy={250-(section.roof-25)*.1} r="6" className="profile-handle" onPointerDown={e=>start(e,'roof-edge')}><title>Arraste para ajustar a borda do teto</title></circle>
        <circle cx={section.width/2*.94*.1} cy={250-section.shoulder*.1} r="6" className="profile-handle" onPointerDown={e=>start(e,'shoulder')}><title>Arraste para ajustar o ombro</title></circle>
      </>}
    </svg>
    {micro&&<BezierEditor label={`Perfil Bézier de ${section.name}`} paths={Array.from({length:5},(_,i)=>({id:`segment-${i}`,curve:section.profileBezier?.[i]??emptyCurve(),base:(u:number)=>{const clean={...section,profileBezier:undefined};const p=interpolateProfileSegment(clean,i,profile[i],profile[i+1],u);return [p[1],p[2]] as [number,number];}}))} begin={onBegin} end={onEnd} change={curves=>{
      curves[0].knots[0].value[1]=0; // O centro permanece no plano de simetria.
      const before=section.profileBezier;
      for(let i=0;i<curves.length-1;i++){
        const left=curves[i].knots.at(-1)!,right=curves[i+1].knots[0];
        const oldLeft=before?.[i]?.knots.at(-1)?.value??[0,0],oldRight=before?.[i+1]?.knots[0].value??[0,0];
        const leftMoved=left.value.some((v,j)=>v!==oldLeft[j]),rightMoved=right.value.some((v,j)=>v!==oldRight[j]);
        if(leftMoved&&!rightMoved){const delta=left.value.map((v,j)=>v-right.value[j]);right.value=[...left.value];right.incoming=[right.incoming[0]+delta[0],right.incoming[1]+delta[1]];right.outgoing=[right.outgoing[0]+delta[0],right.outgoing[1]+delta[1]];}
        else if(rightMoved&&!leftMoved){const delta=right.value.map((v,j)=>v-left.value[j]);left.value=[...right.value];left.incoming=[left.incoming[0]+delta[0],left.incoming[1]+delta[1]];left.outgoing=[left.outgoing[0]+delta[0],left.outgoing[1]+delta[1]];}
      }
      onChange({profileBezier:curves});
    }}/>}
    <p>{micro?'Arraste os pontos de controle ou use tensão e aresta abaixo.':'Arraste os pontos ou use os controles abaixo.'}</p>
  </div>;
}
