import type {WheelCurveMode} from '../core/wheel-canvas.ts';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {PointerEvent,ReactNode} from 'react';
import {Button,Field} from 'mothership-ds';
import type {Project} from '../core/project.ts';
import {cutoutHeight,cutoutPoints,cutoutShapes,fenderProfiles,fenderStyles,lipStyles,wheelDesign,withWheelDesign,fenderGuidePoint,archCenter,fitFenderToBody,wheelShoulderHeight} from '../core/wheel-design.ts';
import {FenderCurveEditor} from './FenderCurveEditor.tsx';
import type {Axle,WheelDesign} from '../core/wheel-design.ts';
type Slider=(label:string,value:number,min:number,max:number,change:(v:number)=>void,step?:number,unit?:string)=>ReactNode;
export interface WheelCanvasTarget {axle:Axle;mode:WheelCurveMode;section:number}
interface Props {onCanvasTarget:(target:WheelCanvasTarget)=>void;project:Project;change:(p:Project['wheelArches'])=>void;slider:Slider;begin:()=>void;end:()=>void}
function WheelIcon({kind}:{kind:'cutout'|'volume'|'lip'}){
  return <svg className="wheel-tool-icon" viewBox="0 0 32 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 21V15a13 13 0 0 1 26 0v6"/>
    {kind==='cutout'?<><path d="M9 21v-6a7 7 0 0 1 14 0v6" strokeDasharray="2 2"/><path d="M12 16h8m-4-4v8"/></>:kind==='volume'?<><path d="M7 21v-6a9 9 0 0 1 18 0v6"/><path d="m13 5 3-3 3 3m-3-3v7"/></>:<path d="M6 21v-6a10 10 0 0 1 20 0v6" strokeWidth="4"/>}
  </svg>;
}
function WheelDiagram({design:d,floor,volume,project,axle}:{design:WheelDesign;floor:number;volume:boolean;project:Project;axle:Axle}){
  const opening=Array.from({length:97},(_,i)=>[(i/96-.5)*d.width,d.centerHeight+cutoutHeight(d,i/96)] as [number,number]);
  const crest=Array.from({length:65},(_,i)=>fenderGuidePoint(d,i/64)),boundary=Array.from({length:65},(_,i)=>fenderGuidePoint(d,i/64,true));
  const all=volume?[...opening,...crest,...boundary]:opening,maxX=Math.max(...all.map(p=>Math.abs(p[0]))),maxY=Math.max(...all.map(p=>p[1]));
  const scale=Math.min(140/maxX,140/(maxY-floor)),screen=([x,y]:[number,number])=>`${160+x*scale},${170-(y-floor)*scale}`;
  const path=(points:[number,number][])=>`M${screen([points[0][0],floor])} L${points.map(screen).join(' L')} L${screen([points.at(-1)![0],floor])}`;
  const shoulder=useMemo(()=>Array.from({length:41},(_,i)=>{
    const x=-maxX+2*maxX*i/40,t=Math.max(0,Math.min(1,(archCenter(project,axle)+x)/project.length+.5));
    return [x,wheelShoulderHeight(project,(t-.5)*project.length)] as [number,number];
  }),[project,axle,maxX]);
  const crosses=opening.some(([x,y])=>{
    const t=Math.max(0,Math.min(1,(archCenter(project,axle)+x)/project.length+.5));
    return y>=wheelShoulderHeight(project,(t-.5)*project.length);
  });
  return <div className="wheel-diagram">
    <svg viewBox="0 0 320 190" role="img" aria-label="Relação entre abertura, crista e transição">
      <path d={`M15 170H305 M${160-d.offset*scale} 15V180`} stroke="var(--bw-line)" strokeDasharray="3 4"/>
      {volume&&<><path d={path(boundary)} fill="none" stroke="#8edfbc" strokeDasharray="4 4" strokeWidth="1.5"/><path d={path(crest)} fill="none" stroke="var(--bw-accent)" strokeWidth="2"/></>}
      <polyline points={shoulder.map(screen).join(' ')} fill="none" stroke="#b8a0f0" strokeDasharray="5 3" strokeWidth="2"/>
      <path d={path(opening)} fill="none" stroke="#ffc66e" strokeWidth="2.5"/>
    </svg>
    <div className="wheel-legend"><span>Abertura</span><span>Shoulder Line</span>{volume&&<><span>Crista solicitada</span><span>Influência solicitada</span></>}</div>
    {volume&&<p className="layer-description">O volume e a peça separada usam a Shoulder Line como limite de integração e assentam na superfície da carroceria.</p>}
    {crosses&&d.enabled&&project.wheelArches.enabled&&<p role="status" className="layer-description">A abertura cruza a Shoulder Line. Reduza a altura do arco ou do centro em Abertura, ou eleve o ombro. O volume do fender não desloca o ombro.</p>}
  </div>;
}
export function WheelArchEditor({project,change,slider,begin,end,onCanvasTarget}:Props){
  const [axle,setAxle]=useState<Axle>('front'),[selected,setSelected]=useState(4),[section,setSection]=useState(3),[expanded,setExpanded]=useState(false);
  const [stage,setStage]=useState<'cutout'|'volume'|'lip'>('cutout');
  const d=wheelDesign(project,axle),f=d.fender,point=d.points[Math.min(selected,d.points.length-1)],sectionIndex=Math.min(section,f.sections.length-1),local=f.sections[sectionIndex];
  const [canvasMode,setCanvasMode]=useState<WheelCurveMode>('opening');
  const bodyFit=useMemo(()=>fitFenderToBody(project,axle),[project,axle]);
  useEffect(()=>onCanvasTarget({axle,mode:canvasMode,section:sectionIndex}),[axle,canvasMode,sectionIndex,onCanvasTarget]);
  const drag=useRef<{design:WheelDesign;index:number}|null>(null);
  const set=(next:WheelDesign)=>change(withWheelDesign(project,axle,next).wheelArches);
  const patch=(values:Partial<WheelDesign>)=>set({...d,...values,...(values.points?{cutoutBezier:undefined}:{})});
  const fender=(values:Partial<WheelDesign['fender']>)=>patch({fender:{...f,enabled:true,...values}});
  const preset=(values:Partial<WheelDesign['fender']>)=>fender({followBody:true,...values,contourBezier:undefined,profileBezier:undefined,preserveRim:true,joinStart:undefined,sections:f.sections.map(({profileBezier,...s})=>s)});
  const lip=(values:Partial<WheelDesign['lip']>)=>patch({lip:{...d.lip,projection:d.lip.projection||12,...values},...(f.construction==='separate'?{fender:{...f,enabled:true}}:{})});
  const options=(values:Record<string,string>)=>Object.entries(values).map(([id,label])=><option key={id} value={id}>{label}</option>);
  const setPoint=(values:Partial<typeof point>)=>patch({shape:'custom',points:d.points.map((p,i)=>i===selected?{...p,...values}:p)});
  const updateSection=(values:Partial<typeof local>)=>fender({sections:f.sections.map((s,i)=>i===sectionIndex?{...s,...values}:s)});
  function move(e:PointerEvent<SVGSVGElement>){
    if(!drag.current)return;
    const rect=e.currentTarget.getBoundingClientRect(),source=drag.current.design,index=drag.current.index;
    const u=Math.max(source.points[index-1].u+.01,Math.min(source.points[index+1].u-.01,((e.clientX-rect.left)/rect.width*640-40)/560));
    const height=Math.max(0,Math.min(1.5,(260-(e.clientY-rect.top)/rect.height*300)/140));
    set({...source,cutoutBezier:undefined,shape:'custom',points:source.points.map((p,i)=>i===index?{...p,u,height}:p)});
  }
  function stop(){if(drag.current){drag.current=null;end();}}
  function cancel(){if(drag.current){set(drag.current.design);drag.current=null;end();}}
  return <div className="wheel-design-editor">
    <div className="panel-title"><h2>Caixas e fenders</h2><span className="eyebrow">Meso</span></div>
    <div className="wheel-axle-map" role="img" aria-label={`Editando caixa ${axle==='front'?'dianteira':'traseira'}; frente do carro à esquerda`}>
      <svg viewBox="0 0 320 70" aria-hidden="true"><path d="M18 48V33L65 25 105 9H213L258 27 300 33V48Z" fill="none" stroke="currentColor" strokeWidth="2"/>
        <circle cx="77" cy="48" r="17" fill={axle==='front'?'var(--bw-accent)':'var(--bw-viewport)'} stroke="currentColor" strokeWidth="2"/>
        <circle cx="246" cy="48" r="17" fill={axle==='rear'?'var(--bw-accent)':'var(--bw-viewport)'} stroke="currentColor" strokeWidth="2"/>
      </svg><span>← Frente · Editando: <strong>{axle==='front'?'dianteiro':'traseiro'}</strong></span>
    </div>
    <div className="wheel-target-actions"><div className="button-group wheel-axles" role="group" aria-label="Eixo da caixa de roda">
      {(['front','rear'] as const).map(id=><button key={id} aria-pressed={axle===id} onClick={()=>{stop();setAxle(id);setSelected(4);setSection(3);}}>{id==='front'?'Dianteiro':'Traseiro'}</button>)}
    </div>
    <Button size="sm" aria-label="Copiar para o outro eixo" title="Copiar os ajustes para o outro eixo" onClick={()=>{end();change(withWheelDesign(project,axle==='front'?'rear':'front',d).wheelArches);}}>Copiar</Button></div>

    {!project.wheelArches.enabled&&<div className="editing-target"><span>Recortes desativados</span><Button size="sm" onClick={()=>change({...project.wheelArches,enabled:true})}>Ativar recortes de roda</Button></div>}
    <label className="arch-toggle"><input type="checkbox" checked={d.enabled} onChange={e=>patch({enabled:e.target.checked})}/>Ativar caixa neste eixo</label>
    <div className="wheel-stage-tabs" role="tablist" aria-label="Etapa da caixa de roda">{([['cutout','Abertura'],['volume','Volume'],['lip','Borda']] as const).map(([id,label])=><button key={id} role="tab" aria-selected={stage===id} onClick={()=>{end();setStage(id);setCanvasMode(id==='cutout'?'opening':id==='volume'?'contour':'section');setExpanded(false);}} aria-label={label}><WheelIcon kind={id}/><span>{label}</span></button>)}</div>
    <p className="wheel-stage-description">{stage==='cutout'?'Desenhe o espaço da roda e ajuste a profundidade interna.':stage==='volume'?'Molde o para-lama e sua passagem para a carroceria.':'Defina o acabamento junto à abertura da roda.'}</p>
    <div className="design-line-actions" role="group" aria-label="Curva de roda no modelo">
      {([['opening','Abertura no modelo'],['contour','Contorno no modelo'],['section','Perfil no modelo']] as const).map(([id,label])=><Button key={id} size="sm" aria-pressed={canvasMode===id} disabled={id!=='opening'&&(!f.enabled||f.construction!=='separate')} onClick={()=>{end();setCanvasMode(id);}}>{label}</Button>)}
    </div>
    <p className="layer-description">Edite a linha sobre a peça. Duplo clique mostra as alças Bézier; os ajustes numéricos continuam disponíveis abaixo.</p>
    {canvasMode==='section'&&<Field label="Perfil no modelo"><select aria-label="Seção no modelo" value={sectionIndex} onChange={e=>{end();setSection(Number(e.target.value));}}>{f.sections.map((s,i)=><option key={i} value={i}>Seção {i+1} · {Math.round(s.u*180)}°</option>)}</select></Field>}
    <WheelDiagram design={d} floor={project.floor} volume={stage==='volume'} project={project} axle={axle}/>
    {stage==='volume'&&<div className="wheel-cross-section" role="img" aria-label="Projeção é o avanço para fora; influência é a largura da transição">
      <svg viewBox="0 0 320 84" aria-hidden="true"><path d="M20 55H80C110 55 110 20 160 20S210 55 240 55H300" fill="none" stroke="var(--bw-accent)" strokeWidth="3"/>
        <path d="M20 55H300 M160 55V20 M80 71H240 M80 66V76 M240 66V76" fill="none" stroke="var(--bw-muted)" strokeDasharray="3 3"/>
        <text x="166" y="43">↕ Projeção</text><text x="160" y="82" textAnchor="middle">↔ Influência da transição</text>
      </svg>
    </div>}
    {stage==='lip'&&<p className="wheel-stage-description">Largura: faixa na chapa ao redor do recorte. Projeção: avanço para fora (Rebaixada recua). A parede interna é o retorno até o fundo da caixa.</p>}
    <fieldset className="wheel-fields" disabled={!project.wheelArches.enabled||!d.enabled}>
    {stage==='cutout'&&<details className="inspector-group" open><summary>Recorte da abertura</summary><div className="inspector-group-content">
      <Field label="Formato do recorte"><select aria-label="Formato do recorte" value={d.shape} onChange={e=>{const shape=e.target.value as WheelDesign['shape'];patch({shape,points:cutoutPoints(shape),...(shape==='elliptical'?{width:900,height:350}:{})});setSelected(4);}}>{options(cutoutShapes)}</select></Field>
      {slider('Largura da abertura',d.width,500,1200,width=>patch({width}))}
      {slider('Altura do arco',d.height,200,600,height=>patch({height}))}
      <details><summary>Posição e profundidade</summary>
      {slider('Altura do centro da abertura',d.centerHeight,250,500,centerHeight=>patch({centerHeight}))}
      {slider('Deslocamento em relação ao eixo',d.offset,-200,200,offset=>patch({offset}))}
      {slider('Profundidade neste eixo',d.depth,100,400,depth=>patch({depth}))}
      </details>
      {d.cutoutBezier&&<p className="layer-description">A abertura usa Bézier no modelo. Os pontos do diagrama ficam disponíveis ao restaurar o contorno anterior.</p>}
      {d.cutoutBezier&&<Button size="sm" onClick={()=>patch({cutoutBezier:undefined})}>Restaurar contorno por pontos</Button>}
      <details><summary>Editar pontos do contorno</summary><fieldset disabled={!!d.cutoutBezier}>
      <div className={`wheel-contour${expanded?' wheel-contour-expanded':''}`} role={expanded?'dialog':undefined} aria-modal={expanded||undefined} aria-label="Editor do contorno" tabIndex={-1} onKeyDown={e=>{if(e.key==='Escape'){cancel();setExpanded(false);}}}>
        <div className="bezier-heading"><strong>Contorno · {axle==='front'?'dianteiro':'traseiro'}</strong><Button size="sm" onClick={()=>setExpanded(v=>!v)}>{expanded?'Concluir':'Ampliar contorno'}</Button></div>
        <svg viewBox="0 0 640 300" preserveAspectRatio="none" aria-label="Pontos do recorte" onPointerMove={move} onPointerUp={stop} onPointerCancel={cancel} onLostPointerCapture={stop}>
          <path d="M40 260H600 M320 30V285" stroke="var(--bw-line)" fill="none"/>
          <path d={`M40 285 L${Array.from({length:97},(_,i)=>{const u=i/96;return `${40+u*560} ${260-cutoutHeight(d,u)/d.height*140}`;}).join(' L')} L600 285`} stroke="var(--bw-accent)" strokeWidth="3" fill="none"/>
          {d.points.map((p,i)=><circle key={i} data-point={i} cx={40+p.u*560} cy={260-p.height*140} r={i===selected?8:6} fill={i===selected?'#ffc66e':'var(--bw-accent)'} stroke="var(--bw-bg)" strokeWidth="2" aria-label={`Ponto ${i+1}`} onPointerDown={e=>{e.preventDefault();(e.currentTarget.ownerSVGElement?.parentElement as HTMLElement)?.focus({preventScroll:true});setSelected(i);if(i===0||i===d.points.length-1)return;begin();drag.current={design:structuredClone(d),index:i};e.currentTarget.ownerSVGElement?.setPointerCapture(e.pointerId);}}/>) }
        </svg>
        <p className="layer-description">Arraste os pontos internos. As extremidades acompanham a largura da abertura. Frente do carro à esquerda.</p>
      </div>
      <Field label="Ponto do recorte"><select aria-label="Ponto do recorte" value={Math.min(selected,d.points.length-1)} onChange={e=>setSelected(Number(e.target.value))}>{d.points.map((_,i)=><option key={i} value={i}>Ponto {i+1}{i===0||i===d.points.length-1?' · extremidade':''}</option>)}</select></Field>
      {selected>0&&selected<d.points.length-1&&<>
        {slider('Posição do ponto',point.u*100,(d.points[selected-1].u+.01)*100,(d.points[selected+1].u-.01)*100,u=>setPoint({u:u/100}),.1,'%')}
        {slider('Altura do ponto',point.height*d.height,0,d.height*1.5,height=>setPoint({height:height/d.height}))}
        <label className="arch-toggle"><input type="checkbox" checked={point.smooth} onChange={e=>setPoint({smooth:e.target.checked})}/>Transição suave neste ponto</label>
      </>}
      <div className="design-line-actions"><Button size="sm" disabled={d.points.length>=41} onClick={()=>{const i=Math.min(selected,d.points.length-2),a=d.points[i],b=d.points[i+1];if(b.u-a.u<.02)return;const u=(a.u+b.u)/2;patch({shape:'custom',points:[...d.points.slice(0,i+1),{u,height:cutoutHeight(d,u)/d.height,smooth:true},...d.points.slice(i+1)]});setSelected(i+1);}}>Inserir ponto</Button><Button size="sm" disabled={selected===0||selected===d.points.length-1||d.points.length<=3} onClick={()=>{patch({shape:'custom',points:d.points.filter((_,i)=>i!==selected)});setSelected(Math.max(0,selected-1));}}>Remover ponto</Button></div>
      </fieldset></details>
    </div></details>}
    {stage==='volume'&&<details className="inspector-group" open><summary>Volume do fender</summary><div className="inspector-group-content">
      <Field label="Construção do para-lama"><select aria-label="Construção do para-lama" value={f.construction??'surface'} onChange={e=>fender({construction:e.target.value==='separate'?'separate':undefined})}><option value="surface">Deformação da carroceria · legado</option><option value="separate">Alargador sobreposto · malha separada</option></select></Field>
      <Button size="sm" onClick={()=>preset({construction:'separate',enabled:true,style:'organic',profile:'soft',integration:'overlaid',projection:45,width:d.width+100,height:d.height+60,influence:80,softness:.9})}>Criar alargador separado</Button>
      {f.construction==='separate'&&<><label className="arch-toggle"><input type="checkbox" checked={!!f.followBody} onChange={e=>fender({followBody:e.target.checked})}/>Acompanhar curvatura da carroceria</label><p className="layer-description">{f.followBody?'Volume acompanha a forma da chapa, com projeção própria e assentamento na borda.':'Encaixe anterior: núcleo independente e assentamento na faixa externa.'} A peça continua separada do body.</p></>}
      <label className="arch-toggle"><input type="checkbox" checked={f.enabled} onChange={e=>fender({enabled:e.target.checked})}/>Esculpir fender</label>
      <p className="layer-description">{f.enabled?'Fender ativo neste eixo.':'Ajuste um controle para ativar o fender neste eixo.'}</p>
      <div className="wheel-presets" role="group" aria-label="Ponto de partida do fender">
        <Button size="sm" onClick={()=>preset({construction:'separate',style:'organic',profile:'soft',integration:'integrated',projection:45,width:d.width+160,height:d.height+90,influence:240,softness:.9})}>Suave</Button>
        <Button size="sm" onClick={()=>preset({construction:'separate',style:'organic',profile:'hard',integration:'defined',projection:70,width:d.width+180,height:d.height+100,influence:180,softness:.6})}>Esportivo</Button>
        <Button size="sm" onClick={()=>preset({construction:'separate',style:'box',profile:'soft',integration:'integrated',projection:75,width:d.width+220,height:d.height+110,influence:200,softness:.8})}>Box</Button>
      </div>
      {slider('Projeção lateral',f.projection,0,180,projection=>fender({projection}))}
      <p className="layer-description">{f.construction==='separate'?'Avanço lateral da peça. O encaixe respeita o espaço disponível na chapa.':'Quanto o para-lama avança para fora da lateral, com término antes da Shoulder Line.'}</p>
      {slider('Influência do fender',f.influence,40,500,influence=>fender({influence}))}
      <p className="layer-description">Alcance da transição ao redor da crista. Maior = passagem mais ampla.</p>
      {slider('Suavidade da transição',(f.softness??.75)*100,0,100,softness=>fender({softness:softness/100}),1,'%')}
      <Field label="Transição com a carroceria"><select aria-label="Integração do fender" value={f.integration} onChange={e=>fender({integration:e.target.value as typeof f.integration})}>{options({integrated:'Suave e integrada',defined:'Ombro definido',overlaid:'Painel sobreposto',extended:'Transição estendida'})}</select></Field>
      <details className="inspector-group"><summary>Refinar com Bézier</summary><div className="inspector-group-content">
        {f.construction==='separate'?<FenderCurveEditor design={d} axle={axle} section={sectionIndex} selectSection={setSection} change={fender} begin={begin} end={end}/>:<><p className="layer-description">As curvas refinam a peça separada, preservando o body.</p><Button size="sm" onClick={()=>fender({construction:'separate'})}>Refinar como peça separada</Button></>}
      </div></details>
      <p className="layer-description">Aplicar uma base Suave/Esportivo/Box reinicia as curvas de refino; Desfazer restaura os ajustes.</p>
      <details><summary>Forma e perfil do volume</summary>
      <Field label="Estilo do fender"><select aria-label="Estilo do fender" value={f.style} onChange={e=>fender({style:e.target.value as typeof f.style})}>{options(fenderStyles)}</select></Field>
      <Field label="Perfil da expansão"><select aria-label="Perfil da expansão" value={f.profile} onChange={e=>fender({profile:e.target.value as typeof f.profile})}>{options(fenderProfiles)}</select></Field>
      {slider('Largura da crista',f.width,500,1800,width=>fender({width}))}
      {slider('Altura da crista',f.height,80,900,height=>fender({height}))}
      <p className="layer-description">{f.construction==='separate'?'A faixa externa é limitada à lateral, sem se espalhar sobre o capô.':'Crista e influência independentes da abertura. O volume se integra abaixo da Shoulder Line.'}</p>
      {f.construction==='separate'?<Button size="sm" onClick={()=>fender({width:Math.min(1800,d.width+180),height:Math.min(900,d.height+100)})}>Ajustar crista à abertura</Button>:<>
        <Button size="sm" disabled={!bodyFit} onClick={()=>{if(bodyFit)fender(bodyFit);}}>Ajustar volume à chapa</Button>
        <p className="layer-description">{bodyFit?'Ajusta largura e altura da crista para deixar espaço de transição abaixo do ombro. Preserva abertura e projeção.':'Sem altura suficiente para acomodar o volume. Reduza o centro da abertura ou eleve o ombro.'}</p>
      </>}
      </details>
      <details><summary>Seções locais do fender</summary>
        <Field label="Seção do fender"><select aria-label="Seção do fender" value={sectionIndex} onChange={e=>setSection(Number(e.target.value))}>{f.sections.map((s,i)=><option key={i} value={i}>Seção {i+1} · {Math.round(s.u*180)}°</option>)}</select></Field>
        {sectionIndex>0&&sectionIndex<f.sections.length-1&&slider('Posição da seção',local.u*180,(f.sections[sectionIndex-1].u+.01)*180,(f.sections[sectionIndex+1].u-.01)*180,u=>updateSection({u:u/180}),.1,'°')}
        {slider('Projeção da seção',local.projection*100,0,200,projection=>updateSection({projection:projection/100}),1,'%')}
        {slider('Influência da seção',local.influence*100,25,200,influence=>updateSection({influence:influence/100}),1,'%')}
        <div className="design-line-actions"><Button size="sm" disabled={f.sections.length>=21} onClick={()=>{const i=Math.min(sectionIndex,f.sections.length-2),a=f.sections[i],b=f.sections[i+1];if(b.u-a.u<.02)return;fender({sections:[...f.sections.slice(0,i+1),{u:(a.u+b.u)/2,projection:(a.projection+b.projection)/2,influence:(a.influence+b.influence)/2},...f.sections.slice(i+1)]});setSection(i+1);}}>Inserir seção</Button><Button size="sm" disabled={sectionIndex===0||sectionIndex===f.sections.length-1||f.sections.length<=2} onClick={()=>{fender({sections:f.sections.filter((_,i)=>i!==sectionIndex)});setSection(sectionIndex-1);}}>Remover seção do fender</Button></div>
      </details>
    </div></details>}
    {stage==='lip'&&<details className="inspector-group" open><summary>Borda da abertura · Arch lip</summary><div className="inspector-group-content">
      <p className="layer-description">{d.lip.projection?'Acabamento ativo neste eixo.':'Ajustar o perfil ou a largura ativa a borda. Projeção zero desativa.'}</p>
      <Field label="Acabamento da borda"><select aria-label="Acabamento da borda" value={d.lip.style} onChange={e=>lip({style:e.target.value as typeof d.lip.style})}>{options(lipStyles)}</select></Field>
      {slider('Largura da borda',d.lip.width,5,80,width=>lip({width}))}
      {slider('Projeção da borda',d.lip.projection,0,40,projection=>lip({projection}))}
    </div></details>}
    </fieldset>
    <details className="arch-settings"><summary title="Ajustes compartilhados pelos dois eixos">Arcos de roda <span>{project.wheelArches.enabled?'Ativos':'Desativados'}</span></summary><div>
      <label className="arch-toggle"><input type="checkbox" checked={project.wheelArches.enabled} onChange={e=>change({...project.wheelArches,enabled:e.target.checked})}/>Recortar arcos de roda</label>
      {slider('Raio dos arcos',project.wheelArches.radius,340,500,radius=>change({...project.wheelArches,radius,...(project.wheelArches.axles?{axles:Object.fromEntries(Object.entries(project.wheelArches.axles).map(([key,value])=>[key,{...value!,width:radius*2,height:radius}]))}:{})}))}
      {slider('Profundidade da caixa',project.wheelArches.depth,100,400,depth=>change({...project.wheelArches,depth,...(project.wheelArches.axles?{axles:Object.fromEntries(Object.entries(project.wheelArches.axles).map(([key,value])=>[key,{...value!,depth}]))}:{})}))}
      <p className="layer-description">Atenção: estes ajustes substituem largura/altura ou profundidade nos dois eixos. Para editar só o eixo selecionado, use Abertura.</p>
    </div></details>

  </div>;
}
