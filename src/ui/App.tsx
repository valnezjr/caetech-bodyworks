import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Field, Input, ThemeProvider } from 'mothership-ds';
import { buildMesh, validateMesh, wheelArchIssues } from '../core/geometry.ts';
import { createProject, insertSection, parseProject, readProject, serializeProject } from '../core/project.ts';
import type { Project, Section } from '../core/project.ts';
import * as History from '../core/history.ts';
import { confirmDiscard, download, openProject, recoveryKey, saveProject } from '../platform.ts';
import { exportGLB } from './scene.ts';
import type { MaterialMode, View } from './scene.ts';
import { Viewport } from './Viewport.tsx';
import { SectionEditor } from './SectionEditor.tsx';
import { BridgePanel } from './BridgePanel.tsx';

const format=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0});
function loadInitial() {
  for (const key of [recoveryKey,`${recoveryKey}-previous`]) {
    try {
      const text=localStorage.getItem(key);
      if (text) return {project:readProject(text),message:'Projeto recuperado da cópia local. Salve em arquivo para guardar uma versão portátil.',recovered:true};
    } catch { /* Tenta a última cópia válida antes de iniciar um projeto. */ }
  }
  return {project:createProject(),message:'Laboratório pronto. Comece selecionando uma seção.',recovered:false};
}

interface SliderProps { label:string; value:number; min:number; max:number; step?:number; unit?:string; change:(v:number)=>void; begin:()=>void; end:()=>void }
function Slider({label,value,min,max,step=1,unit='mm',change,begin,end}:SliderProps) {
  const [draft,setDraft]=useState(String(Math.round(value/step)*step));
  useEffect(()=>setDraft(String(Math.round(value/step)*step)),[value,step]);
  function commit() {
    const n=Number(draft);
    if (draft.trim() && Number.isFinite(n) && n>=min && n<=max) change(Math.max(min,Math.min(max,Math.round(n/step)*step)));
    else setDraft(String(value));
    end();
  }
  return <div className="parameter">
    <div className="parameter-label"><label>{label}</label><div className="parameter-value">
      <Input type="number" aria-label={`${label}: valor`} value={draft} min={min} max={max} step={step}
        onFocus={begin} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur();}} />
      <span>{unit}</span>
    </div></div>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
      onPointerDown={begin} onPointerUp={end} onPointerCancel={end} onBlur={end}
      onKeyDown={begin} onKeyUp={end} onChange={e=>change(Number(e.target.value))} />
  </div>;
}

export function App() {
  const [boot]=useState(loadInitial);
  const [state,setState]=useState(()=>History.history(boot.project));
  const project=state.present;
  const [selected,setSelected]=useState(project.sections[3].id);
  const [view,setView]=useState<View>('perspective');
  const [bridgeOpen,setBridgeOpen]=useState(false);
  const [mode,setMode]=useState<MaterialMode>('clay');
  const [showSections,setShowSections]=useState(true),[showWheels,setShowWheels]=useState(true);
  const [message,setMessage]=useState(boot.message),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [saved,setSaved]=useState(boot.recovered?'':serializeProject(project));
  const serialized=useMemo(()=>serializeProject(project),[project]);
  const dirty=serialized!==saved;
  const section=project.sections.find(s=>s.id===selected)??project.sections[0];
  const index=project.sections.indexOf(section);
  const mesh=useMemo(()=>buildMesh(project),[project]);
  const archIssues=useMemo(()=>wheelArchIssues(project),[project]);
  const issues=useMemo(()=>[...archIssues,...validateMesh(mesh)],[mesh,archIssues]);
  const begin=useCallback(()=>setState(History.begin),[]),end=useCallback(()=>setState(History.commit),[]);
  const patch=useCallback((change:Partial<Project>)=>setState(h=>History.change(h,parseProject({...h.present,...change}))),[]);
  function patchSection(changes:Partial<Section>) {
    setState(h=>History.change(h,parseProject({...h.present,sections:h.present.sections.map(s=>s.id===section.id?{...s,...changes}:s)})));
  }

  useEffect(()=>{
    try {
      const current=localStorage.getItem(recoveryKey);
      if (current && current!==serialized) {
        try { readProject(current); localStorage.setItem(`${recoveryKey}-previous`,current); } catch { /* Preserva a cópia anterior válida. */ }
      }
      localStorage.setItem(recoveryKey,serialized);
    } catch { setError('Não foi possível gravar a recuperação local. Use Salvar projeto.'); }
  },[serialized]);
  useEffect(()=>{
    document.title=`${dirty?'• ':''}${project.name} — Caetech Bodyworks`;
    const leaving=(event:BeforeUnloadEvent)=>{if(dirty){event.preventDefault();event.returnValue='';}};
    window.addEventListener('beforeunload',leaving);
    return ()=>window.removeEventListener('beforeunload',leaving);
  },[dirty,project.name]);

  async function task(operation:()=>Promise<void>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await operation(); } catch(e) { setError(e instanceof Error?e.message:String(e)); }
    finally { setBusy(false); }
  }
  function save() {
    void task(async()=>{
      const snapshot=project;
      if (await saveProject(snapshot)) { setSaved(serializeProject(snapshot)); setMessage(window.bodyworks?'Projeto salvo em arquivo.':'Projeto enviado para download. Confira a pasta de downloads.'); }
    });
  }
  function open() {
    void task(async()=>{
      if (dirty && !(await confirmDiscard())) return;
      const p=await openProject();
      if (p) { setState(History.history(p)); setSelected(p.sections[0].id); setSaved(serializeProject(p)); setMessage('Projeto aberto. Parâmetros restaurados.'); }
    });
  }
  function fresh() {
    void task(async()=>{
      if (dirty && !(await confirmDiscard())) return;
      const p=createProject(); setState(History.history(p)); setSelected(p.sections[3].id); setSaved(''); setMessage('Novo estudo iniciado.');
    });
  }
  function exportMesh() {
    void task(async()=>{
      const buffer=await exportGLB(project);
      const ok=window.bodyworks?await window.bodyworks.exportMesh(project.name,new Uint8Array(buffer)):
        (download(`${project.name}.glb`,new Blob([buffer],{type:'model/gltf-binary'})),true);
      if (ok) setMessage('GLB exportado em metros. Rodas e guias ficam fora da malha. Integração com Automation ainda pendente.');
    });
  }
  const actions=useRef({save,open}); actions.current={save,open};
  useEffect(()=>{
    function keys(e:KeyboardEvent) {
      if (!(e.ctrlKey||e.metaKey)) return;
      if (e.key.toLowerCase()==='s') { e.preventDefault(); actions.current.save(); }
      if (e.key.toLowerCase()==='o') { e.preventDefault(); actions.current.open(); }
      const input=(e.target as HTMLElement)?.closest('input,textarea,[contenteditable="true"]');
      if (!input && e.key.toLowerCase()==='z') { e.preventDefault(); setState(e.shiftKey?History.redo:History.undo); }
      if (!input && e.key.toLowerCase()==='y') { e.preventDefault(); setState(History.redo); }
    }
    window.addEventListener('keydown',keys); return ()=>window.removeEventListener('keydown',keys);
  },[]);

  const slider=(label:string,value:number,min:number,max:number,change:(v:number)=>void,step=1,unit='mm')=>
    <Slider label={label} value={value} min={min} max={max} change={change} begin={begin} end={end} step={step} unit={unit} />;

  return <ThemeProvider defaultTheme="flat" defaultMode="dark" persist={false}><div className="app ms-page">
    <header className="app-header">
      <div className="brand"><span className="brand-word">CAETECH <span>/ BODYWORKS</span></span><span className="brand-caption">ESTÚDIO DE CARROCERIAS PARAMÉTRICAS</span></div>
      <div className="header-actions"><Button size="sm" onClick={fresh} disabled={busy}>Novo</Button><Button size="sm" onClick={open} disabled={busy}>Abrir</Button><Button size="sm" onClick={save} disabled={busy}>Salvar projeto</Button><Button size="sm" onClick={()=>setBridgeOpen(true)} disabled={busy}>Pacote 3D</Button><Button size="sm" variant="solid" onClick={exportMesh} disabled={busy||issues.length>0}>Exportar GLB ↗</Button></div>
    </header>
    <div className="project-bar"><span>{project.name}<span className="dirty">{dirty?' • alterações sem salvar':''}</span></span><div><Badge>Geometry Lab · 0.3</Badge><span className="local-label">{window.bodyworks?'Desktop':'Prévia no navegador'} · local</span></div></div>
    <main className="workspace">
      <aside className="structure" aria-label="Estrutura do projeto">
        <div className="panel-title"><h2>Estrutura</h2><span>{project.sections.length} seções</span></div>
        <div className="project-fields"><Field label="Nome do estudo"><Input aria-label="Nome do estudo" value={project.name} maxLength={80} onFocus={begin} onBlur={end} onChange={e=>{if(e.target.value.trim())patch({name:e.target.value});}} /></Field></div>
        <h3 className="section-heading">PROPORÇÕES</h3>
        <div className="global-parameters">
          {slider('Comprimento',project.length,2500,6500,v=>patch({length:v,wheelbase:Math.min(project.wheelbase,v-600)}),10)}
          {slider('Entre-eixos',project.wheelbase,1400,project.length-600,v=>patch({wheelbase:v}),10)}
        </div>
        <details className="arch-settings"><summary>Arcos de roda <span>{project.wheelArches.enabled?'Ativos':'Desativados'}</span></summary><div>
          <label className="arch-toggle"><input type="checkbox" checked={project.wheelArches.enabled} onChange={e=>patch({wheelArches:{...project.wheelArches,enabled:e.target.checked}})} />Recortar arcos de roda</label>
          {slider('Raio dos arcos',project.wheelArches.radius,340,500,v=>patch({wheelArches:{...project.wheelArches,radius:v}}))}
          {slider('Profundidade da caixa',project.wheelArches.depth,100,400,v=>patch({wheelArches:{...project.wheelArches,depth:v}}))}
          <p>Contorno circular nos dois eixos, com pernas verticais até a base. Controles compartilhados entre frente e traseira.</p>
        </div></details>
        <div className="section-heading heading-row"><h3>SEÇÕES TRANSVERSAIS</h3><span>frente → traseira</span></div>
        <div className="section-list" role="group" aria-label="Seções transversais">{project.sections.map((s,i)=><button key={s.id} type="button" className="section-row" aria-pressed={s.id===section.id} onClick={()=>{end();setSelected(s.id);}}>
          <span className="section-number">{String(i+1).padStart(2,'0')}</span><span>{s.name}</span><span className="section-position">{Math.round(s.t*100)}%</span>
        </button>)}</div>
        <div className="section-actions"><Button size="sm" disabled={index===project.sections.length-1||project.sections.length>=40||(project.sections[index+1]?.t??0)-section.t<.03} onClick={()=>{
          const id=crypto.randomUUID();setState(h=>History.change(History.commit(h),insertSection(h.present,section.id,id)));setSelected(id);
        }}>+ Inserir após</Button><Button size="sm" disabled={index===0||index===project.sections.length-1||project.sections.length<=4} onClick={()=>{
          setState(h=>History.change(History.commit(h),parseProject({...h.present,sections:h.present.sections.filter(s=>s.id!==section.id)})));setSelected(project.sections[index-1].id);
        }}>Excluir</Button></div>
        <div className="lab-note"><span className="eyebrow">LABORATÓRIO GEOMÉTRICO</span><p>Uma superfície contínua a partir de seções simétricas, com caixas de roda paramétricas.</p><p>Vidros e preparação para o Automation entram nas próximas etapas.</p></div>
      </aside>
      <section className="stage" aria-label="Área de modelagem">
        <div className="stage-toolbar"><div className="button-group" aria-label="Câmera">{([['perspective','3D'],['side','Lateral'],['top','Superior'],['front','Frente']] as const).map(([key,label])=><button key={key} aria-pressed={view===key} onClick={()=>setView(key)}>{label}</button>)}</div><div className="history-actions"><Button size="sm" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" disabled={!state.past.length&&!state.baseline} onClick={()=>setState(History.undo)}>↶</Button><Button size="sm" aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)" disabled={!state.future.length} onClick={()=>setState(History.redo)}>↷</Button></div></div>
        <div className="viewport-frame"><Viewport project={project} mesh={mesh} selected={section.id} mode={mode} view={view} sections={showSections} wheels={showWheels} onSelect={id=>{end();setSelected(id);}} />
          <div className="stage-label"><span className="eyebrow">{view==='perspective'?'PERSPECTIVA':view==='side'?'VISTA LATERAL':view==='top'?'VISTA SUPERIOR':'VISTA FRONTAL'}</span><span>{section.name} · simetria ativa</span></div>
          {archIssues.length>0&&<div className="stage-warning" role="alert">Arcos suspensos: {archIssues.join(' ')} A edição continua disponível; a exportação fica bloqueada até corrigir.</div>}
          <div className="stage-hint">{view==='perspective'?'Arraste para orbitar · botão direito para mover · rolagem para zoom':'Arraste para mover · rolagem para zoom'}<br/>Clique em uma seção para selecioná-la</div>
        </div>
        <div className="stage-bottom"><div className="button-group" aria-label="Visualização">{([['clay','Clay'],['reflection','Reflexos'],['wireframe','Wireframe']] as const).map(([key,label])=><button key={key} aria-pressed={mode===key} onClick={()=>setMode(key)}>{label}</button>)}</div><label><input type="checkbox" checked={showSections} onChange={e=>setShowSections(e.target.checked)} />Seções</label><label><input type="checkbox" checked={showWheels} onChange={e=>setShowWheels(e.target.checked)} />Rodas de referência</label></div>
      </section>
      <aside className="inspector" aria-label="Propriedades da seção">
        <div className="panel-title"><h2>Seção {String(index+1).padStart(2,'0')}</h2><Badge>Simétrica</Badge></div>
        <SectionEditor project={project} section={section} onChange={patchSection} onBegin={begin} onEnd={end} />
        <div className="inspector-fields"><Field label="Nome da seção"><Input aria-label="Nome da seção" value={section.name} maxLength={80} onFocus={begin} onBlur={end} onChange={e=>{if(e.target.value.trim())patchSection({name:e.target.value});}} /></Field>
          {index>0&&index<project.sections.length-1&&slider('Posição longitudinal',section.t*100,(project.sections[index-1].t+.015)*100,(project.sections[index+1].t-.015)*100,v=>patchSection({t:v/100}),.1,'%')}
          {slider('Largura',section.width,300,2600,v=>patchSection({width:v}))}
          {slider('Altura do teto',section.roof,Math.max(project.floor+150,section.shoulder+40),2400,v=>patchSection({roof:v}))}
          {slider('Altura do ombro',section.shoulder,project.floor+60,section.roof-40,v=>patchSection({shoulder:v}))}
          {slider('Largura superior',section.roofRatio*100,30,95,v=>patchSection({roofRatio:v/100}),1,'%')}
        </div>
        <div className="geometry-report"><span className="eyebrow">MALHA DE EDIÇÃO</span><div><span>Vértices</span><strong>{format.format(mesh.positions.length/3)}</strong></div><div><span>Triângulos</span><strong>{format.format(mesh.indices.length/3)}</strong></div><p>{issues.length?issues.join(' '):'Malha fechada · sem faces degeneradas'}</p><small>Verificação básica. Auto-interseções e regras do SDK ainda não são avaliadas.</small></div>
      </aside>
    </main>
    <footer className="status-bar"><span role={error?'alert':'status'}>{error||message}</span><span>{busy?'Processando…':'mm · X longitudinal · Y vertical'}</span></footer>
  </div><BridgePanel open={bridgeOpen} onClose={()=>setBridgeOpen(false)} project={project} issues={issues} onBusy={setBusy} onMessage={setMessage} /></ThemeProvider>;
}
