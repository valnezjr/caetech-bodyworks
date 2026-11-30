import { useEffect, useRef, useState } from 'react';
import { Button, Modal } from 'mothership-ds';
import type { Project } from '../core/project.ts';
import { serializeProject } from '../core/project.ts';
import type { BlenderStatus } from '../platform.ts';
import { download } from '../platform.ts';
import { exportGLB } from './scene.ts';

interface Props {open:boolean;onClose:()=>void;project:Project;issues:string[];onBusy:(busy:boolean)=>void;onMessage:(text:string)=>void}
export function BridgePanel({open,onClose,project,issues,onBusy,onMessage}:Props) {
  const [blender,setBlender]=useState<BlenderStatus|null>(null),[loading,setLoading]=useState(false);
  const [running,setRunning]=useState(false),[logs,setLogs]=useState(''),[message,setMessage]=useState(''),[error,setError]=useState('');
  const canceled=useRef(false);
  useEffect(()=>{
    if(!open||!window.bodyworks) return;
    let active=true;setLoading(true);setError('');
    window.bodyworks.blenderStatus().then(value=>{if(active)setBlender(value);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    const unsubscribe=window.bodyworks.onExportLog(text=>setLogs(value=>(value+text).slice(-32_000)));
    return ()=>{active=false;unsubscribe();};
  },[open]);
  async function choose() {
    if(!window.bodyworks)return;
    setLoading(true);setError('');
    try {setBlender(await window.bodyworks.chooseBlender());}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setLoading(false);}
  }
  async function convert() {
    if(!window.bodyworks||running)return;
    canceled.current=false;
    setRunning(true);onBusy(true);setError('');setMessage('Preparando a malha…');setLogs('');
    try {
      const data=await exportGLB(project);
      if(canceled.current){setMessage('Conversão cancelada.');return;}
      const result=await window.bodyworks.exportBundle(new Uint8Array(data),serializeProject(project));
      if(result.logs)setLogs(result.logs.slice(-32_000));
      if(result.ok) {const text=`Pacote 3D salvo em ${result.directory}`;setMessage(text);onMessage(text);}
      else if(result.canceled) setMessage('Conversão cancelada. Nenhum pacote parcial foi publicado.');
      else {setMessage('');setError(result.error||'Falha na conversão.');}
    } catch(e) {setMessage('');setError(e instanceof Error?e.message:String(e));}
    finally {setRunning(false);onBusy(false);}
  }
  return <Modal open={open} onClose={()=>{if(!running)onClose();}} title="Exportar pacote 3D" size="lg" dismissable={!running} className={`bridge-modal ${running?'bridge-running':''}`}
    footer={<><Button size="sm" disabled={!logs||running} onClick={()=>download('bodyworks-conversion.log',new Blob([logs],{type:'text/plain'}))}>Salvar log</Button>
      {running?<Button size="sm" onClick={()=>{canceled.current=true;void window.bodyworks?.cancelExport().catch(e=>setError(e.message));}}>Cancelar conversão</Button>:<Button size="sm" variant="solid" disabled={loading||!blender?.available||issues.length>0} onClick={()=>void convert()}>Gerar FBX e pacote</Button>}</>}>
    <div className="bridge-content" aria-busy={running}>
      <p>Exporte a carroceria como FBX, com GLB original, projeto editável e relatório de verificação. Cada exportação cria uma pasta própria no destino escolhido.</p>
      {!window.bodyworks?<p>Esta exportação está disponível no aplicativo desktop. No navegador, use Exportar GLB.</p>:<>
        <div className="blender-install"><div><strong>{loading?'Procurando Blender…':blender?.available?`Blender ${blender.version}`:'Blender não encontrado'}</strong><small>{blender?.path||'Selecione o executável de uma instalação local.'}</small></div><Button inline size="sm" disabled={loading||running} onClick={()=>void choose()}>Selecionar Blender</Button></div>
        <p className="bridge-limit">O FBX é uma malha intermediária. Rigging, UVs pelt, materiais e importação no SDK do Automation ainda precisam ser preparados e validados.</p>
        {issues.length>0&&<p role="alert">Corrija a geometria antes de exportar: {issues.join(' ')}</p>}
        {error&&<p role="alert">{error}</p>}
        {message&&<p role="status" className="bridge-message">{message}</p>}
        {logs&&<pre className="bridge-log" tabIndex={0} aria-label="Log da conversão">{logs}</pre>}
      </>}
    </div>
  </Modal>;
}
