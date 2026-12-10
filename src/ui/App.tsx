import {CarBodyEditor} from './CarBodyEditor.tsx';
import {assemblyBaseId} from '../core/assembly-model.ts';
import type {ModularBody} from '../core/modular-body.ts';
import {ModularBodyEditor} from './ModularBodyEditor.tsx';
import {createGuidedAssemblyProject,createModularVolumeProject,createModularFrontProject} from '../core/modular-preset.ts';
import {defaultCutRadii} from '../core/visual-language.ts';
import {VisualLanguageEditor} from './VisualLanguageEditor.tsx';
import {scopedRefineGeometry,exportGeometry} from './geometry-job.ts';
import type {ScopedFairOptions} from '../core/scoped-fairing.ts';
import {windowControlCurves} from '../core/side-windows.ts';
import {SurfaceTools} from './SurfaceTools.tsx';
import type {SurfaceDraft} from './SurfaceTools.tsx';
import {createSurfaceLoop} from '../core/surface-loops.ts';
import { canvasPaths,densityProject } from '../core/canvas-edit.ts';
import type {CanvasTool} from '../core/canvas-edit.ts';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Badge, Button, Field, Input, ThemeProvider } from 'mothership-ds';
import {useGeometry} from './useGeometry.ts';
import {refineGeometry} from './geometry-job.ts';
import { architecturePreset, createProject, createHatchbackProject, duplicateSection, insertSection, moveCabinBoundary, parseProject, readProject, serializeProject } from '../core/project.ts';
import type { Project, Section, ProfilePointId } from '../core/project.ts';
import {overhangs,setOverhang,resizeDimensions} from '../core/project.ts';
import {bodyPresets,createBodyPreset} from '../core/body-presets.ts';
import type {BodyPresetId} from '../core/body-presets.ts';
import * as History from '../core/history.ts';
import { confirmDiscard, download, openProject, recoveryKey, saveProject } from '../platform.ts';
import { exportGLB } from './scene.ts';
import type { MaterialMode, View } from './scene.ts';
import { Viewport } from './Viewport.tsx';
import { BridgePanel } from './BridgePanel.tsx';
import { CharacterLines } from './CharacterLines.tsx';
import {SurfaceTreatmentEditor} from './SurfaceTreatmentEditor.tsx';
import { DesignLineEditor } from './DesignLineEditor.tsx';
import {SideWindowEditor} from './SideWindowEditor.tsx';
import type {WheelCanvasTarget} from './WheelArchEditor.tsx';
import {WheelArchEditor} from './WheelArchEditor.tsx';

const format=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0});
type EditorAction=History.History|((history:History.History)=>History.History);
function editorReducer(state:{history:History.History;error:string},action:EditorAction) {
  try { const history=typeof action==='function'?action(state.history):action;return {history,error:history.present===state.history.present?state.error:''}; }
  catch(error) { return {...state,error:error instanceof Error?error.message:String(error)}; }
}
function loadInitial() {
  for (const key of [recoveryKey,`${recoveryKey}-previous`]) {
    try {
      const text=localStorage.getItem(key);
      if (text) return {project:readProject(text),message:'Projeto recuperado da cópia local. Salve em arquivo para guardar uma versão portátil.',recovered:true};
    } catch { /* Tenta a última cópia válida antes de iniciar um projeto. */ }
  }
  const sections=new URLSearchParams(location.search).get('editor')==='sections';
  return {project:sections?createProject():createGuidedAssemblyProject(),message:sections?'Editor por seções pronto.':'Carro pronto para modelar. Clique na cabine, na frente ou na traseira para editar.',recovered:false};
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
        onFocus={begin} onChange={e=>{const text=e.target.value;setDraft(text);const n=Number(text);if(text.trim()&&Number.isFinite(n)&&n>=min&&n<=max)change(Math.max(min,Math.min(max,Math.round(n/step)*step)));}} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur();}} />
      <span>{unit}</span>
    </div></div>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
      onPointerDown={begin} onPointerUp={end} onPointerCancel={end} onBlur={end}
      onKeyDown={begin} onKeyUp={end} onChange={e=>change(Number(e.target.value))} />
  </div>;
}

export function App() {
  const [boot]=useState(loadInitial);
  const [editor,setState]=useReducer(editorReducer,{history:History.history(boot.project),error:''});
  const state=editor.history;
  const project=state.present;
  const liveProject=useRef(project);liveProject.current=project;
  const [selected,setSelected]=useState(project.sections[3].id);
  const [view,setView]=useState<View>('perspective');
  const [keepCamera,setKeepCamera]=useState(false);
  function suggestView(next:View){if(!keepCamera)setView(next);}
  const [visualEditing,setVisualEditing]=useState(true);
  const [designLayer,setDesignLayer]=useState<'macro'|'meso'|'micro'>('macro');
  const [macroTool,setMacroTool]=useState<'volumes'|'sections'|'structure'>('sections');
  const [mesoTool,setMesoTool]=useState<'lines'|'transitions'|'profiles'|'arches'|'language'>('lines');
  const [lineTool,setLineTool]=useState<'structure'|'character'>('structure');
  const [microTool,setMicroTool]=useState<'points'|'lines'|'windows'>('points');
  const [macroParameter,setMacroParameter]=useState<'roof'|'width'|'shoulder'>('roof');
  const [mesoParameter,setMesoParameter]=useState<'roof'|'width'|'shoulder'>('roof');
  const [characterSelected,setCharacterSelected]=useState('');
  const [wheelTarget,setWheelTarget]=useState<WheelCanvasTarget>({axle:'front',mode:'opening',section:3});
  const [bezier,setBezier]=useState(false);
  const [curveSpace,setCurveSpace]=useState<'line'|'view'>('line');
  const [handleScope,setHandleScope]=useState<'point'|'line'>('point');
  const [freeHandles,setFreeHandles]=useState(false);
  const [guidedDrag,setGuidedDrag]=useState(true);
  const [fitToken,setFitToken]=useState(boot.project.modularBody?.assembly?1:0);
  const [modularPreview,setModularPreview]=useState<ModularBody|null>(null);
  const [selectedModule,setSelectedModule]=useState('');
  const [macroVolume,setMacroVolume]=useState<'front'|'cabin'|'rear'>('cabin');
  const [surfaceSelected,setSurfaceSelected]=useState('');
  const [surfaceDraft,setSurfaceDraft]=useState<SurfaceDraft|null>(null);
  const [bodyBase,setBodyBase]=useState<BodyPresetId>('hatch-modern');
  const [activeLine,setActiveLine]=useState<ProfilePointId>('roof-center');
  const [microPoint,setMicroPoint]=useState<ProfilePointId>('shoulder');
  const [bridgeOpen,setBridgeOpen]=useState(false);
  const [mode,setMode]=useState<MaterialMode>('clay');
  const [showSections,setShowSections]=useState(true),[showWheels,setShowWheels]=useState(true);
  const [showGuides,setShowGuides]=useState(true);
  const [message,setMessage]=useState(boot.message),[error,setError]=useState(''),[busy,setBusy]=useState(false),[processing,setProcessing]=useState('Processando operação…');
  const [saved,setSaved]=useState(boot.recovered?'':serializeProject(project));
  const serialized=useMemo(()=>serializeProject(project),[project]);
  const dirty=serialized!==saved;
  const section=project.sections.find(s=>s.id===selected)??project.sections[0];
  const index=project.sections.indexOf(section);
  const volumesMode=designLayer==='macro'&&macroTool==='volumes';
  const sectionsMode=designLayer==='macro'&&macroTool==='sections';
  const structureMode=designLayer==='macro'&&macroTool==='structure';
  const mesoLinesMode=designLayer==='meso'&&mesoTool==='lines';
  const finishingMode=designLayer==='micro'&&microTool==='lines';
  const linesMode=structureMode||mesoLinesMode||finishingMode;
  const characterMode=mesoLinesMode&&lineTool==='character';
  const profileMode=designLayer==='micro'&&microTool==='points'||designLayer==='meso'&&mesoTool==='profiles';
  const windowsMode=designLayer==='micro'&&microTool==='windows';
  const languageMode=designLayer==='meso'&&mesoTool==='language';
  const archesMode=designLayer==='meso'&&mesoTool==='arches';
  const transitionsMode=designLayer==='meso'&&mesoTool==='transitions';
  const geometry=useGeometry(project,archesMode||windowsMode&&!!state.baseline),{mesh,pending:meshPending}=geometry;
  const canvasTool=useMemo<CanvasTool>(()=>({layer:designLayer,kind:archesMode?'wheel':windowsMode?'window':volumesMode?'envelope':profileMode||sectionsMode?'profile':linesMode||languageMode?characterMode?'character':'design':'transition',volume:macroVolume,parameter:volumesMode?macroParameter:mesoParameter,line:activeLine,section:section.id,character:characterSelected,wheelAxle:wheelTarget.axle,wheelMode:wheelTarget.mode,wheelSection:wheelTarget.section,wheelMesh:archesMode?mesh:undefined}),[archesMode,wheelTarget,mesh,designLayer,windowsMode,volumesMode,profileMode,sectionsMode,linesMode,languageMode,characterMode,macroVolume,macroParameter,mesoParameter,activeLine,section.id,characterSelected]);
  useEffect(()=>{if(!windowsMode)setSurfaceDraft(null);},[windowsMode]);
  useEffect(()=>{if(surfaceSelected&&!project.surfaceLoops?.some(l=>l.id===surfaceSelected))setSurfaceSelected('');},[project.surfaceLoops,surfaceSelected]);
  function convertWindows(){
    const w=project.sideWindows;if(!w?.enabled)return;
    try{const start=w.followCabin?project.layout.cabinStart:w.start,finish=w.followCabin?project.layout.cabinEnd:w.end,first=w.band==='greenhouse'?1:2;
      const map=([u,v]:[number,number]):[number,number]=>[start+u*(finish-start),first+v];
      const loops=windowControlCurves(project).map((curve,i)=>{const contour={...curve,knots:curve.knots.map(k=>({...k,value:map(k.value),incoming:map(k.incoming),outgoing:map(k.outgoing)}))};return {...createSurfaceLoop(contour.knots.slice(0,-1).map(k=>k.value),'window',`Janela lateral ${i+1}`,crypto.randomUUID(),true),contour,cornerRadii:contour.knots.slice(0,-1).map(()=>Math.max(18,w.trimWidth*2)),width:w.trimWidth,depth:w.recess??1};});
      const next=parseProject({...project,sideWindows:{...w,enabled:false},surfaceLoops:[...(project.surfaceLoops??[]),...loops]});end();setState(h=>History.change(h,next));setSurfaceSelected(loops[0].id);setVisualEditing(true);setError('');
    }catch(e){setError(e instanceof Error?e.message:String(e));}
  }
  function finishSurface(){
    if(!surfaceDraft)return;
    try{
      const loop=createSurfaceLoop(surfaceDraft.points,surfaceDraft.kind,surfaceDraft.name,crypto.randomUUID(),surfaceDraft.mirror,!!surfaceDraft.centerSymmetry);
      loop.cornerRadii=defaultCutRadii(project,loop);
      const next=parseProject({...project,...(surfaceDraft.kind==='window'&&surfaceDraft.name==='Janela lateral'&&project.sideWindows?{sideWindows:{...project.sideWindows,enabled:false}}:{}),surfaceLoops:[...(project.surfaceLoops??[]),loop]});
      end();setState(h=>History.change(h,next));setSurfaceSelected(loop.id);setSurfaceDraft(null);setError('');setMessage(`${loop.name}: contorno criado. Arraste os pontos para editar.`);
    }catch(e){setError(e instanceof Error?e.message:String(e));}
  }
  function chooseLayer(layer:typeof designLayer){
    end();setDesignLayer(layer);setVisualEditing(true);
    if(layer==='macro'&&macroTool==='structure')setActiveLine('roof-center');
    if(layer==='meso'&&mesoTool==='lines'&&(activeLine==='roof-center'||activeLine==='roof-edge'))setActiveLine('shoulder');
    suggestView(layer==='macro'&&macroTool==='sections'||layer==='micro'&&microTool==='points'||layer==='meso'&&mesoTool==='profiles'?'front':'side');
  }
  const editablePaths=useMemo(()=>canvasPaths(project,canvasTool),[project,canvasTool]);

  const duplicateGap=Math.abs((project.sections[index<project.sections.length-1?index+1:index-1]?.t??section.t)-section.t);
  const archIssues=meshPending?[]:geometry.archIssues,issues=meshPending?[]:geometry.issues;
  const begin=useCallback(()=>setState(History.begin),[]),end=useCallback(()=>setState(History.commit),[]);
  const patch=useCallback((change:Partial<Project>)=>setState(h=>History.change(h,parseProject({...h.present,...change}))),[]);
  function patchSection(changes:Partial<Section>) {
    setState(h=>History.change(h,parseProject({...h.present,sections:h.present.sections.map(s=>s.id===section.id?{...s,...changes}:s)})));
  }
  function editSection(id:string,changes:Partial<Section>) {
    setState(h=>History.change(h,parseProject({...h.present,sections:h.present.sections.map(s=>s.id===id?{...s,...changes}:s)})));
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

  async function task(operation:()=>Promise<void>,label='Processando operação…') {
    if (busy) return;
    setBusy(true);setProcessing(label); setError('');
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    try { await operation(); } catch(e) { setError(e instanceof Error?e.message:String(e)); }
    finally { setBusy(false); }
  }
  function applyVisualProject(next:Project){
    if(JSON.stringify(next.visualLanguage)===JSON.stringify(project.visualLanguage)&&JSON.stringify(next.surfaceLoops)===JSON.stringify(project.surfaceLoops)&&JSON.stringify(next.surfaceTreatments)===JSON.stringify(project.surfaceTreatments)){end();setState(h=>History.change(h,parseProject(next)));return;}
    void task(async()=>{const source=project,parsed=parseProject(next);await exportGeometry(parsed);if(liveProject.current!==source){setMessage('O estudo mudou; a alteração de linguagem não foi aplicada.');return;}end();setState(h=>History.change(h,parsed));setMessage('Linguagem visual aplicada com malha validada. Use Desfazer para comparar.');},'Validando linguagem visual…');
  }
  function refineSelection(options:ScopedFairOptions){void task(async()=>{const source=project,result=await scopedRefineGeometry(source,options);if(liveProject.current!==source){setMessage('O estudo mudou; o refino não foi aplicado.');return;}if(result.changed){end();setState(h=>History.change(h,result.project));}setMessage(result.changed?`Seleção refinada. Deslocamento avaliado: ${result.maxDisplacement.toFixed(2)} mm. Use Desfazer para comparar.`:'A seleção já está regular ou protegida.');},'Refinando curvas selecionadas…');}
  function refine(){
    void task(async()=>{
      const source=project,result=await refineGeometry(source);
      if(liveProject.current!==source){setMessage('O estudo mudou durante o processamento. Clique em Refinar carroceria novamente para usar a forma atual.');return;}
      if(result.changed){end();setState(h=>History.change(h,result.project));setMessage(project.sideWindows?.enabled?'Carroceria refinada. Curvas, molduras e coluna das janelas regularizadas. Use Desfazer para comparar.':'Carroceria refinada. Curvas entre pontos suavizadas. Use Desfazer para comparar.');}
      else setMessage('A carroceria já está com este refinamento aplicado.');
    },'Refinando carroceria…');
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
      if (p) { setState(History.history(p)); setSelected(p.sections[0].id); setSaved(serializeProject(p)); setMessage('Projeto aberto. Parâmetros restaurados.');if(p.modularBody?.assembly)setFitToken(v=>v+1); }
    });
  }
  function fresh(kind:'basic'|'hatchback'|'modular-front'|'modular-basic'|'guided'|BodyPresetId=new URLSearchParams(location.search).get('editor')==='sections'?'basic':'guided') {
    void task(async()=>{
      if (dirty && !(await confirmDiscard())) return;
      const p=kind==='guided'?createGuidedAssemblyProject():kind==='modular-basic'?createModularVolumeProject():kind==='modular-front'?createModularFrontProject():kind==='hatchback'?createHatchbackProject():kind==='basic'?createProject():createBodyPreset(kind); setState(History.history(p)); setSelected(p.sections[3].id); setSaved('');setSelectedModule(p.modularBody?.assembly?assemblyBaseId:'');setView(p.modularBody?.assembly?'perspective':view);setModularPreview(null);if(p.modularBody?.assembly)setFitToken(v=>v+1); setMessage(p.modularBody?.assembly?'Carro pronto para editar. Selecione uma região.':'Novo estudo iniciado.');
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
      <div className="header-actions"><Button size="sm" onClick={()=>fresh()} disabled={busy}>Novo</Button>{!project.modularBody?.assembly&&<Button size="sm" aria-label="Abrir hatchback de validação" onClick={()=>fresh('hatchback')} disabled={busy}>Hatchback</Button>}<Button size="sm" onClick={open} disabled={busy}>Abrir</Button><Button size="sm" onClick={save} disabled={busy}>Salvar projeto</Button>{!project.modularBody?.assembly&&<Button size="sm" onClick={refine} disabled={busy||meshPending||!!project.modularBody}>Refinar carroceria</Button>}<Button size="sm" onClick={()=>setBridgeOpen(true)} disabled={busy||meshPending}>Pacote 3D</Button><Button size="sm" variant="solid" onClick={exportMesh} disabled={busy||meshPending||issues.length>0}>Exportar GLB ↗</Button></div>
    </header>
    <div className="project-bar"><span>{project.name}<span className="dirty">{dirty?' • alterações sem salvar':''}</span></span><div><Badge>{project.modularBody?.assembly?'Editor de carrocerias':'Geometry Lab · 0.8'}</Badge><span className="local-label">{window.bodyworks?'Desktop':'Prévia no navegador'} · local</span></div></div>
    <main className="workspace">
      <aside className="structure" aria-label="Estrutura do projeto">
        <div className="panel-title"><h2>{project.modularBody?.assembly?'Partes do carro':'Estrutura'}</h2><span>{project.modularBody?`${project.modularBody.modules.length} ${project.modularBody.assembly?'partes':'módulos'}`:`${project.sections.length} seções`}</span></div>
        <div className="project-fields"><Field label="Nome do estudo"><Input aria-label="Nome do estudo" value={project.name} maxLength={80} onFocus={begin} onBlur={end} onChange={e=>{if(e.target.value.trim())patch({name:e.target.value});}} /></Field></div>
        {project.modularBody?.assembly?<><p className="layer-description">Clique numa parte do carro ou escolha abaixo. As peças já estão no lugar.</p><div className="section-list" role="group" aria-label="Partes do carro">{project.modularBody.modules.map(m=><button type="button" key={m.id} className="section-row" aria-pressed={(selectedModule||assemblyBaseId)===m.id} onClick={()=>{end();setSelectedModule(m.id);}}>{m.name}</button>)}</div></>:project.modularBody?<><Button size="sm" onClick={()=>fresh('guided')}>Começar carro guiado</Button><p className="layer-description">Este estudo usa o laboratório anterior. O novo editor já começa com uma carroceria pronta. Salve antes de trocar.</p><p className="layer-description">Estudo modular experimental. Selecione e ajuste as partes no painel Composição modular. Seções e proporções da carroceria convencional não se aplicam a este estudo.</p></>:<>
        <h3 className="section-heading">PROPORÇÕES · MACRO</h3>
        <div className="global-parameters">
          {slider('Comprimento',project.length,2500,6500,v=>patch(resizeDimensions(project,v,Math.min(project.wheelbase,v-600))),10)}
          {slider('Entre-eixos',project.wheelbase,1400,project.length-600,v=>patch(resizeDimensions(project,project.length,v)),10)}
          {(['front','rear'] as const).map(end=>{
            const spans=overhangs(project),other=spans[end==='front'?'rear':'front'];
            return <div key={end}>{slider(`Overhang ${end==='front'?'dianteiro':'traseiro'}`,spans[end],Math.max(300,2500-project.wheelbase-other),6500-project.wheelbase-other,v=>patch(setOverhang(project,end,v)))}</div>;
          })}
          <p className="layer-description">Overhang: distância do eixo à seção da extremidade. Alterá-lo mantém o entre-eixos e o overhang oposto; o perfil se redistribui pelo novo comprimento. Os arcos de fechamento avançam além dessa seção.</p>
        </div>
        <button className="structure-shortcut" onClick={()=>{chooseLayer('meso');setMesoTool('arches');}}>Arcos de roda <span>Meso →</span></button>
        <div className="section-heading heading-row"><h3>SEÇÕES · MACRO</h3><span>frente → traseira</span></div>
        <div className="section-list" role="group" aria-label="Seções transversais">{project.sections.map((s,i)=><button key={s.id} type="button" className="section-row" aria-pressed={s.id===section.id} onClick={()=>{end();setSelected(s.id);}}>
          <span className="section-number">{String(i+1).padStart(2,'0')}</span><span>{s.name}</span><span className="section-position">{Math.round(s.t*100)}%</span>
        </button>)}</div>
        <div className="section-actions"><Button size="sm" disabled={index===project.sections.length-1||project.sections.length>=40||(project.sections[index+1]?.t??0)-section.t<.03} onClick={()=>{
          const id=crypto.randomUUID();setState(h=>History.change(History.commit(h),insertSection(h.present,section.id,id)));setSelected(id);
        }}>+ Inserir</Button><Button size="sm" disabled={project.sections.length>=40||duplicateGap<.03} onClick={()=>{
          const id=crypto.randomUUID();setState(h=>History.change(History.commit(h),duplicateSection(h.present,section.id,id)));setSelected(id);
        }}>Duplicar</Button><Button size="sm" disabled={index===0||index===project.sections.length-1||project.sections.length<=4} onClick={()=>{
          setState(h=>History.change(History.commit(h),parseProject({...h.present,sections:h.present.sections.filter(s=>s.id!==section.id)})));setSelected(project.sections[index-1].id);
        }}>Excluir</Button></div>
        <div className="lab-note"><span className="eyebrow">LABORATÓRIO GEOMÉTRICO</span><p>Uma superfície contínua a partir de seções simétricas, com caixas de roda paramétricas.</p><p>Macro organiza a estrutura; Meso molda as superfícies; Micro refina o acabamento.</p></div>
      </>} </aside>
      <section className="stage" aria-label="Área de modelagem">
        <div className="stage-toolbar"><div className="button-group" aria-label="Câmera">{([['perspective','3D'],['side','Lateral'],['top','Superior'],['front','Frente']] as const).map(([key,label])=><button key={key} aria-pressed={view===key} onClick={()=>{setKeepCamera(true);setView(key);}}>{label}</button>)}</div><div className="history-actions">{project.modularBody&&<Button size="sm" onClick={()=>setFitToken(v=>v+1)}>Enquadrar</Button>}<Button size="sm" aria-pressed={keepCamera} onClick={()=>setKeepCamera(v=>!v)} title="Preserva o ângulo e o zoom ao trocar o alvo de edição">Manter câmera</Button><Button size="sm" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" disabled={!state.past.length&&!state.baseline} onClick={()=>setState(History.undo)}>↶</Button><Button size="sm" aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)" disabled={!state.future.length} onClick={()=>setState(History.redo)}>↷</Button>{!project.modularBody?.assembly&&<Button size="sm" disabled={!!project.modularBody} aria-pressed={visualEditing} onClick={()=>setVisualEditing(v=>!v)}>{visualEditing?'Edição visual ligada':'Edição visual desligada'}</Button>}</div></div>
        <div className="viewport-frame"><Viewport fitToken={fitToken} modularPreview={modularPreview} selectedModule={selectedModule} onModuleSelect={id=>{end();setSelectedModule(id);}} surfaceSelected={surfaceSelected} surfaceDraft={surfaceDraft} surfaceEditing={windowsMode&&visualEditing&&geometry.hasMesh} onSurfaceDraft={setSurfaceDraft} onSurfaceFinish={finishSurface} onSurfaceWarning={setError} hidden={!geometry.hasMesh} interactive={archesMode||!!state.baseline} geometryBackend={geometry.backend} curveSpace={curveSpace} onPlaneView={next=>{setKeepCamera(true);setView(next);}} onBezier={()=>{setBezier(true);setHandleScope('point');}} canvasTool={canvasTool} bezier={bezier} handleScope={handleScope} freeHandles={freeHandles} guidedDrag={guidedDrag} onProject={next=>setState(h=>History.change(h,parseProject(next)))} project={project} meshProject={geometry.project} mesh={mesh} selected={section.id} mode={mode} view={view} sections={showSections&&!project.modularBody} wheels={showWheels&&(!project.modularBody||!!project.modularBody.assembly)} guides={showGuides&&!project.modularBody} activeLine={activeLine} editing={!project.modularBody&&geometry.hasMesh&&visualEditing&&(!windowsMode||!!project.sideWindows?.enabled)}
          onSelect={id=>{end();setSelected(id);}} onEdit={editSection} onBegin={begin} onEnd={end} onCancel={()=>setState(History.cancel)} onCameraInteraction={()=>setKeepCamera(true)} />
          {(meshPending||busy)&&<span className="surface-updating" role="status" aria-live="polite">{busy?processing:'Atualizando superfície…'}</span>}
          {geometry.error&&<div className="viewport-error" role="alert"><p>Não foi possível atualizar a carroceria: {geometry.error}</p><p>Seu estudo permanece preservado.</p><Button size="sm" onClick={geometry.retry}>Tentar novamente</Button></div>}
          {meshPending&&!busy&&<Button size="sm" onClick={geometry.cancel} style={{position:'absolute',right:12,top:48,zIndex:5}}>Cancelar atualização</Button>}
          {!project.modularBody&&<nav className="model-navigation" aria-label="Seletores de modelagem">
        <div className="layer-tabs" role="tablist" aria-label="Camada de design">{([['macro','Macro'],['meso','Meso'],['micro','Micro']] as const).map(([key,label])=><button key={key} role="tab" aria-selected={designLayer===key} onClick={()=>chooseLayer(key)}>{label}</button>)}</div>
        {designLayer==='macro'&&<div className="micro-tool-tabs" role="tablist" aria-label="Ferramenta Macro">{([['volumes','Volumes'],['sections','Seções'],['structure','Silhueta e cabine']] as const).map(([key,label])=><button key={key} role="tab" aria-selected={macroTool===key} onClick={()=>{end();setMacroTool(key);if(key==='structure')setActiveLine('roof-center');suggestView(key==='sections'?'front':'side');}}>{label}</button>)}</div>}
        {designLayer==='meso'&&<div className="micro-tool-tabs" role="tablist" aria-label="Ferramenta Meso">{([['lines','Linhas de design'],['transitions','Transições'],['profiles','Perfis de superfície'],['arches','Arcos de roda'],['language','Linguagem visual']] as const).map(([key,label])=><button key={key} role="tab" aria-selected={mesoTool===key} onClick={()=>{end();setMesoTool(key);if(key==='lines'&&(activeLine==='roof-center'||activeLine==='roof-edge'))setActiveLine('shoulder');suggestView(key==='profiles'?'front':'side');setShowGuides(true);}}>{label}</button>)}</div>}
        {designLayer==='micro'&&<div className="micro-tool-tabs" role="tablist" aria-label="Ferramenta Micro">
          <button role="tab" aria-selected={microTool==='points'} onClick={()=>{end();setMicroTool('points');suggestView('front');}}>Refino do perfil</button>
          <button role="tab" aria-selected={microTool==='lines'} onClick={()=>{end();setMicroTool('lines');suggestView('side');setShowGuides(true);}}>Tratamento de linhas</button>
          <button role="tab" aria-selected={windowsMode} onClick={()=>{end();setMicroTool('windows');suggestView('side');setShowGuides(false);setShowSections(false);}}>Vidros e painéis</button>
        </div>}
        {volumesMode&&!project.modularBody&&<div className="model-volume-selectors" role="group" aria-label="Volume selecionado">{([['front','Frontal'],['cabin','Cabine'],['rear','Traseiro']] as const).map(([key,label])=><button key={key} aria-pressed={macroVolume===key} onClick={()=>{end();setMacroVolume(key);setVisualEditing(true);suggestView(macroParameter==='width'?'top':'side');}}><small>Volume</small>{label}</button>)}</div>}
          </nav>}
          <div className="model-targets" style={windowsMode||project.modularBody?{display:'none'}:undefined} role="group" aria-label="Alvo de edição">
            {volumesMode||transitionsMode?<><span>{volumesMode?'Contorno do volume':'Transição entre loops'}</span>{([['roof','Altura'],['width','Largura'],['shoulder','Ombro']] as const).filter(([key])=>!volumesMode||key!=='shoulder').map(([key,label])=><button key={key} aria-pressed={(volumesMode?macroParameter:mesoParameter)===key} onClick={()=>{end();if(volumesMode)setMacroParameter(key);else setMesoParameter(key);setVisualEditing(true);suggestView(key==='width'?'top':'side');}}>{label}</button>)}</>:
            sectionsMode?<><span>Seção · {section.name}</span><button onClick={()=>{setKeepCamera(true);setView('front');}}>Ver perfil</button></>:
            linesMode&&!characterMode?<><span>Linha de design</span>{([['roof-center','Silhouette'],['roof-edge','Greenhouse'],['shoulder','Beltline'],['widest','Shoulder line'],['rocker','Rocker'],['underbody','Assoalho']] as const).filter(([key])=>finishingMode||(structureMode?key==='roof-center'||key==='roof-edge':key!=='roof-center'&&key!=='roof-edge')).map(([key,label])=><button key={key} aria-pressed={activeLine===key} onClick={()=>{end();setActiveLine(key);setMicroPoint(key);setShowGuides(true);setVisualEditing(true);suggestView('side');}}>{label}</button>)}</>:null}
          </div>
          <div className="stage-label"><span className="eyebrow">{view==='perspective'?'PERSPECTIVA':view==='side'?'VISTA LATERAL':view==='top'?'VISTA SUPERIOR':'VISTA FRONTAL'}</span><span>{project.modularBody?(project.modularBody.modules.find(m=>m.id===selectedModule)??project.modularBody.modules[0]).name:section.name} · simetria ativa</span></div>
          {archIssues.length>0&&<div className="stage-warning" role="alert">Arcos suspensos: {archIssues.join(' ')} A edição continua disponível; a exportação fica bloqueada até corrigir.</div>}
          <div className="stage-hint">{project.modularBody?'Clique numa parte para selecionar · arraste as alças para ajustar':windowsMode?'Edite o contorno no canvas · Duplo clique mostra as alças':archesMode?'Edite a curva sobre a peça · Duplo clique mostra as alças':visualEditing?'Edite a linha amarela · Shift seleciona vários · Esc cancela':'Arraste para orbitar · rolagem para zoom'}<br/>{project.modularBody?'Arraste no fundo para orbitar · rolagem para aproximar':windowsMode?'Shift seleciona pontos · Esc cancela o gesto':archesMode?'Abertura, contorno e perfis disponíveis no painel':'Clique em uma seção para selecioná-la'}</div>
        </div>
        <div className="stage-bottom"><div className="button-group" aria-label="Visualização">{([['clay','Clay'],['reflection','Reflexos'],['wireframe','Wireframe']] as const).map(([key,label])=><button key={key} aria-pressed={mode===key} onClick={()=>setMode(key)}>{label}</button>)}</div>{!project.modularBody?.assembly&&<><label><input type="checkbox" disabled={!!project.modularBody} checked={showGuides&&!project.modularBody} onChange={e=>setShowGuides(e.target.checked)} />Linhas de design</label><label><input type="checkbox" disabled={!!project.modularBody} checked={showSections&&!project.modularBody} onChange={e=>setShowSections(e.target.checked)} />Seções</label></>}<label><input type="checkbox" disabled={!!project.modularBody&&!project.modularBody.assembly} checked={showWheels&&(!project.modularBody||!!project.modularBody.assembly)} onChange={e=>setShowWheels(e.target.checked)} />Rodas de referência</label></div>
      </section>
      <aside className="inspector" aria-label="Ferramentas de design">

        {!project.modularBody&&<>        <details className="inspector-group" open={!windowsMode}><summary>Edição no canvas</summary><div className="inspector-group-content">
          <Field label="Movimento das curvas"><select aria-label="Movimento das curvas" value={curveSpace} onChange={e=>{end();setCurveSpace(e.target.value as typeof curveSpace);}}><option value="line">No plano da linha</option><option value="view">Livre na vista · 3D</option></select></Field>
          <label className="arch-toggle" title="Mantém um eixo por gesto. O gizmo permite escolher o eixo explicitamente."><input type="checkbox" checked={guidedDrag} onChange={e=>setGuidedDrag(e.target.checked)}/>Guiar arraste por um eixo</label>
          <label className="arch-toggle"><input type="checkbox" checked={bezier} onChange={e=>setBezier(e.target.checked)}/>Ativar edição Bézier</label>
          {bezier&&<><label className="bezier-density">Mostrar alças<select aria-label="Alças no canvas" value={handleScope} onChange={e=>setHandleScope(e.target.value as typeof handleScope)}><option value="point">Do ponto selecionado</option><option value="line">Da linha inteira</option></select></label>
          <label className="arch-toggle"><input type="checkbox" checked={freeHandles} onChange={e=>setFreeHandles(e.target.checked)}/>Alças independentes</label></>}
          <label className="bezier-density">Densidade de pontos · {editablePaths.reduce((n,p)=>n+p.curve.knots.length-(p.closed?1:p.end?2:0),0)} controles<input aria-label="Densidade de pontos no canvas" type="range" min="0" max="2" step="1" disabled={!editablePaths.length} value={Math.max(0,...editablePaths.map(p=>p.curve.density))} onPointerDown={begin} onPointerUp={end} onBlur={end} onKeyDown={begin} onKeyUp={end} onChange={e=>setState(h=>History.change(h,parseProject(densityProject(h.present,canvasTool,Number(e.target.value)))))} /></label>
          {bezier&&<p className="layer-description">Edite um plano por vez. Troque o par nos botões do canvas; o outro pode aparecer como referência. Os controles ampliados mantêm a curva e suas proteções.</p>}
          <p className="layer-description">Shift + clique seleciona vários. Duplo clique num ponto ativa suas alças. Arraste os pontos ou as setas do gizmo. Alt libera uma alça; Ctrl isola um ponto; Ctrl + clique na alça retrai; Esc cancela.</p>
        </div></details></>}
        {project.modularBody?.assembly?<CarBodyEditor project={project} selected={selectedModule} onSelect={setSelectedModule} onProject={next=>setState(h=>History.change(h,parseProject(next)))} onPreview={setModularPreview} slider={slider} begin={begin} end={end} onAdvanced={()=>fresh('basic')}/>:project.modularBody?<ModularBodyEditor onPreview={setModularPreview} body={project.modularBody} selected={selectedModule} onSelect={setSelectedModule} change={modularBody=>patch({modularBody})} slider={slider} begin={begin} end={end}/>:languageMode?<VisualLanguageEditor project={project} section={section.id} line={activeLine} busy={busy||meshPending} onLine={line=>{end();setActiveLine(line);setShowGuides(true);setVisualEditing(true);}} onChange={applyVisualProject} onRefine={refineSelection}/>:linesMode?<>
        <div className="panel-title"><h2>{structureMode?'Silhueta e cabine':finishingMode?'Tratamento de linhas':'Linhas de design'}</h2><Badge>{designLayer==='macro'?'Macro':designLayer==='meso'?'Meso':'Micro'}</Badge></div>
        {mesoLinesMode&&<div className="micro-tool-tabs" role="tablist" aria-label="Tipo de linha">
          <button role="tab" aria-selected={lineTool==='structure'} onClick={()=>{end();setLineTool('structure');}}>Estrutura</button>
          <button role="tab" aria-selected={lineTool==='character'} onClick={()=>{end();setLineTool('character');}}>Relevos e rebaixos · {project.characterLines.length}</button>
        </div>}
        {!characterMode?
<div>{finishingMode&&project.visualLanguage&&<p className="layer-description">Tratamento compartilhado em Meso → Linguagem visual. Ajustes locais podem voltar a herdar o padrão.</p>}{finishingMode&&!project.visualLanguage&&<SurfaceTreatmentEditor project={project} line={activeLine} change={surfaceTreatments=>patch({surfaceTreatments})} begin={begin} end={end}/>}        <DesignLineEditor onEndFlow={endFlow=>patch({endFlow})} localControls={!finishingMode} onBatch={sections=>patch({sections})} active={activeLine} project={project} selected={section.id} begin={begin} end={end} />{finishingMode&&<Button size="sm" onClick={()=>{end();setMicroPoint(activeLine);setMicroTool('points');suggestView('front');}}>Refinar perfil desta linha</Button>}<p className="layer-description">{activeLine==='roof-center'?'Silhueta central contínua: teto, dianteira e traseira até a base da carroceria.':'Loop contínuo: edite pontos e alças nas laterais, na frente e na traseira. Os nós de junção são compartilhados e a edição mantém a simetria.'}</p></div>:
        <CharacterLines selected={characterSelected} onSelected={id=>{setCharacterSelected(id);suggestView('side');}} project={project} change={characterLines=>patch({characterLines})} begin={begin} end={end} />}
        </>:volumesMode?<>
          <Button size="sm" disabled={busy} onClick={()=>fresh('guided')}>Iniciar composição modular</Button><details><summary>Laboratório anterior por bordas</summary><Button size="sm" disabled={busy} onClick={()=>fresh('modular-basic')}>Base modular livre</Button><Button size="sm" disabled={busy} onClick={()=>fresh('modular-front')}>Iniciar estudo modular experimental</Button></details><p className="layer-description">Abre outro estudo com nariz, canais e para-lamas conectados. Salve o trabalho atual antes de trocar.</p>
          <div className="panel-title"><h2>Arquitetura</h2><Badge>Volumes contínuos</Badge></div>
          <div className="inspector-group"><div className="inspector-group-content">
            <Field label="Base inicial"><select aria-label="Base inicial" value={bodyBase} onChange={e=>setBodyBase(e.target.value as BodyPresetId)}>{bodyPresets.map(base=><option key={base.id} value={base.id}>{base.label}</option>)}</select></Field>
            <p className="layer-description">{bodyPresets.find(base=>base.id===bodyBase)?.description} Todas as proporções, seções, linhas e junções continuam livres para edição.</p>
            <Button size="sm" disabled={busy} onClick={()=>fresh(bodyBase)}>Iniciar com esta base</Button>
            <p className="layer-description">Inicia outro estudo com uma base de forma e proporção; não altera o projeto ao apenas escolher na lista.</p>
          </div></div>
          <p className="layer-description">Escolher uma arquitetura aplica proporções-base à carroceria. Ajuste os volumes abaixo para personalizar.</p>
          <Field label="Arquitetura"><select aria-label="Arquitetura" value={project.layout.architecture} onChange={e=>{const next=architecturePreset(project,e.target.value as Project['layout']['architecture']);patch({layout:next.layout,sections:next.sections});}}>
            <option value="one-volume">Monovolume</option><option value="two-volume">Dois volumes</option><option value="two-and-half-volume">Dois volumes e meio</option><option value="three-volume">Três volumes</option>
          </select></Field>
          <details className="inspector-group"><summary>Configuração mecânica</summary><div className="inspector-group-content"><Field label="Posição do motor · configuração"><select aria-label="Posição do motor" value={project.layout.enginePosition} onChange={e=>patch({layout:{...project.layout,enginePosition:e.target.value as Project['layout']['enginePosition']}})}>
            <option value="front">Dianteiro</option><option value="front-mid">Dianteiro central</option><option value="rear-mid">Traseiro central</option><option value="rear">Traseiro</option>
          </select></Field>
          <p className="layer-description">A posição do motor fica registrada no projeto. A geometria do compartimento ainda não é gerada.</p></div></details>
          <div className="macro-boundaries"><strong>Cabine · limites da massa</strong>
            {slider('Início da cabine',project.layout.cabinStart*100,5,Math.min(90,project.layout.cabinEnd*100-8),v=>setState(h=>History.change(h,parseProject(moveCabinBoundary(h.present,'cabinStart',v/100)))),1,'%')}
            {slider('Fim da cabine',project.layout.cabinEnd*100,Math.max(10,project.layout.cabinStart*100+8),98,v=>setState(h=>History.change(h,parseProject(moveCabinBoundary(h.present,'cabinEnd',v/100)))),1,'%')}
          </div>
          <div className="editing-target"><span>Editando volume</span><strong>{macroVolume==='front'?'Frontal':macroVolume==='cabin'?'Cabine':'Traseiro'}</strong></div>
          {slider('Largura da massa',project.layout.volumes[macroVolume].width*100,70,130,v=>patch({layout:{...project.layout,volumes:{...project.layout.volumes,[macroVolume]:{...project.layout.volumes[macroVolume],width:v/100}}}}),1,'%')}
          {slider('Altura da massa',project.layout.volumes[macroVolume].height*100,70,130,v=>patch({layout:{...project.layout,volumes:{...project.layout.volumes,[macroVolume]:{...project.layout.volumes[macroVolume],height:v/100}}}}),1,'%')}

        </>:windowsMode?<>
          <SurfaceTools onConvert={convertWindows} project={project} selected={surfaceSelected} draft={surfaceDraft} onDraft={setSurfaceDraft} onFinish={finishSurface} onSelect={id=>{end();setSurfaceSelected(id);setVisualEditing(true);}} onChange={surfaceLoops=>{end();patch({surfaceLoops});}} onDraw={(draft,view)=>{end();setSurfaceDraft(draft);setSurfaceSelected('');setVisualEditing(true);setView(view);setError('');}}/>
          <details className="inspector-group" open={!!project.sideWindows&&!surfaceSelected&&!surfaceDraft}><summary>Janelas laterais paramétricas anteriores</summary><SideWindowEditor project={project} change={sideWindows=>patch({sideWindows})} slider={slider} begin={begin} end={end}/></details>
        </>:archesMode?<>
        <WheelArchEditor onCanvasTarget={setWheelTarget} project={project} change={wheelArches=>patch({wheelArches})} slider={slider} begin={begin} end={end}/>
        </>:<>
        <div className="panel-title"><h2>{sectionsMode?`Seção ${String(index+1).padStart(2,'0')}`:transitionsMode?'Transições da superfície':`Perfil · ${String(index+1).padStart(2,'0')}`}</h2><Badge>{sectionsMode?'Macro · loop':transitionsMode?'Meso · campo':'Simétrico'}</Badge></div>
        <p className="layer-description">{sectionsMode?'Seções transversais definem as proporções e preservam sua identidade.':transitionsMode?'Campos de altura, largura e ombro combinam as transições entre seções.':'Pontos e tensão refinam o perfil da mesma superfície.'}</p>
        <p className="layer-description">{profileMode||sectionsMode?'O perfil selecionado aparece em amarelo. Use a vista frontal para altura e largura.':'A linha amarela controla a transição ativa.'}</p>
        {profileMode&&<div className="micro-controls">
          <Field label="Ponto do perfil"><select aria-label="Ponto do perfil" value={microPoint} onChange={e=>setMicroPoint(e.target.value as ProfilePointId)}>
            <option value="roof-center">Centro do teto · linha central</option><option value="roof-edge">Borda do teto · linha superior</option><option value="shoulder">Ombro · linha de cintura</option><option value="widest">Largura máxima · lateral</option><option value="rocker">Caixa inferior · soleira</option><option value="underbody">Assoalho lateral</option>
          </select></Field>
          {(()=>{const c=section.profileControls.find(control=>control.id===microPoint)!;const update=(values:Partial<typeof c>)=>patchSection({profileControls:section.profileControls.map(control=>control.id===microPoint?{...control,...values}:control)});return <>
            {slider('Deslocamento vertical',c.dy,-300,300,v=>update({dy:v}))}{microPoint!=='roof-center'&&slider('Deslocamento lateral',c.dz,-300,300,v=>update({dz:v}))}
            {slider('Tensão da curva',c.tension*100,-100,100,v=>update({tension:v/100,crease:false}),1,'%')}
            <label className="arch-toggle"><input type="checkbox" checked={c.crease} onChange={e=>update({crease:e.target.checked})} />Manter aresta vincada</label>
          </>;})()}
        </div>}
        <div className="inspector-fields"><Field label="Nome da seção"><Input aria-label="Nome da seção" value={section.name} maxLength={80} onFocus={begin} onBlur={end} onChange={e=>{if(e.target.value.trim())patchSection({name:e.target.value});}} /></Field>
          {sectionsMode&&<>{index>0&&index<project.sections.length-1&&slider('Posição longitudinal',section.t*100,(project.sections[index-1].t+.015)*100,(project.sections[index+1].t-.015)*100,v=>patchSection({t:v/100}),.1,'%')}
          {slider('Largura',section.width,300,2600,v=>patchSection({width:v}))}{slider('Altura do teto',section.roof,Math.max(project.floor+150,section.shoulder+40),2400,v=>patchSection({roof:v}))}
          {slider('Altura do ombro',section.shoulder,project.floor+60,section.roof-40,v=>patchSection({shoulder:v}))}{slider('Largura superior',section.roofRatio*100,30,95,v=>patchSection({roofRatio:v/100}),1,'%')}</>}
        </div>

        </>}
        <details className="geometry-report"><summary>Diagnóstico da malha <span>{meshPending?'Atualizando superfície…':issues.length?`${issues.length} aviso(s)`:"Sem alertas básicos"}</span></summary><div><span>Vértices</span><strong>{format.format(mesh.positions.length/3)}</strong></div><div><span>Triângulos</span><strong>{format.format(mesh.indices.length/3)}</strong></div>{mesh.parts?.length?<div><span>Peças separadas</span><strong>{mesh.parts.length}</strong></div>:null}<p>{issues.length?issues.join(' '):project.sideWindows?.enabled?'Body com regiões de vidro, moldura e colunas · sem faces degeneradas':'Malha fechada · sem faces degeneradas'}</p><small>Verificação básica. Auto-interseções e regras do SDK ainda não são avaliadas.</small></details>
      </aside>
    </main>
    <footer className="status-bar"><span role={editor.error||error?'alert':'status'}>{editor.error||error||message}</span><span>{busy?'Processando…':'mm · X longitudinal · Y vertical'}</span></footer>
  </div><BridgePanel open={bridgeOpen} onClose={()=>setBridgeOpen(false)} project={project} issues={issues} onBusy={setBusy} onMessage={setMessage} /></ThemeProvider>;
}
