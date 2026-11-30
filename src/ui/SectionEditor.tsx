import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { sectionPoints } from '../core/geometry.ts';
import type { Project, Section } from '../core/project.ts';

interface Props { project:Project; section:Section; onChange:(patch:Partial<Section>)=>void; onBegin:()=>void; onEnd:()=>void }
export function SectionEditor({project,section,onChange,onBegin,onEnd}:Props) {
  const dragging=useRef<'roof'|'shoulder'|null>(null);
  const points=sectionPoints(project,section).map(([,y,z])=>`${z*.1},${250-y*.1}`).join(' ');
  function start(e:PointerEvent<SVGCircleElement>,type:'roof'|'shoulder') {
    e.preventDefault(); e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId);
    dragging.current=type; onBegin();
  }
  function move(e:PointerEvent<SVGSVGElement>) {
    if (!dragging.current) return;
    const rect=e.currentTarget.getBoundingClientRect();
    const z=((e.clientX-rect.left)/rect.width*320-160)*10;
    const y=(250-((e.clientY-rect.top)/rect.height*280-20))*10;
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
    if (dragging.current==='roof') onChange({
      roof:Math.round(clamp(y+25,Math.max(project.floor+150,section.shoulder+40),2400)),
      roofRatio:clamp(z/(section.width/2),.3,.95),
    });
    else onChange({width:Math.round(clamp(z/.94*2,300,2600)),shoulder:Math.round(clamp(y,project.floor+60,section.roof-40))});
  }
  function end() { if (dragging.current) { dragging.current=null; onEnd(); } }
  return <div className="section-preview">
    <svg viewBox="-160 -20 320 280" aria-label={`Perfil transversal de ${section.name}`} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <path d="M 0 -20 V 260 M -160 250 H 160" className="profile-axis" />
      <polygon points={points} className="profile-body" />
      <circle cx={section.width/2*section.roofRatio*.1} cy={250-(section.roof-25)*.1} r="6" className="profile-handle" onPointerDown={e=>start(e,'roof')}><title>Arraste para alterar teto e largura superior</title></circle>
      <circle cx={section.width/2*.94*.1} cy={250-section.shoulder*.1} r="6" className="profile-handle" onPointerDown={e=>start(e,'shoulder')}><title>Arraste para alterar largura e ombro</title></circle>
    </svg>
    <p>Arraste os pontos ou use os controles abaixo.</p>
  </div>;
}
