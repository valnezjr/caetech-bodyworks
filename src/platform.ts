import { readProject, serializeProject } from './core/project.ts';
import type { Project } from './core/project.ts';

export interface BlenderStatus { available:boolean; path:string|null; version:string }
export interface BundleResult { ok:boolean; canceled:boolean; directory?:string; error?:string; logs:string }

declare global {
  interface Window {
    bodyworks?: {
      openProject(): Promise<{ name: string; text: string } | null>;
      saveProject(name: string, text: string): Promise<boolean>;
      exportMesh(name: string, bytes: Uint8Array): Promise<boolean>;
      confirmDiscard(): Promise<boolean>;
      blenderStatus(): Promise<BlenderStatus>;
      chooseBlender(): Promise<BlenderStatus>;
      exportBundle(data:Uint8Array,text:string): Promise<BundleResult>;
      cancelExport(): Promise<boolean>;
      onExportLog(callback:(text:string)=>void): ()=>void;
    };
  }
}
export const recoveryKey = 'bodyworks-recovery-v1';
export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name.replace(/[\\/:*?"<>|]/g,'_'); a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
export async function saveProject(p: Project): Promise<boolean> {
  const text = serializeProject(p);
  if (window.bodyworks) return window.bodyworks.saveProject(p.name,text);
  download(`${p.name}.caebody`,new Blob([text],{type:'application/json'})); return true;
}
export async function openProject(): Promise<Project | null> {
  if (window.bodyworks) {
    const result = await window.bodyworks.openProject();
    return result ? readProject(result.text) : null;
  }
  return new Promise((resolve,reject)=>{
    const input = document.createElement('input');
    input.type='file'; input.accept='.caebody';
    input.oncancel = ()=>resolve(null);
    input.onchange = async ()=>{
      try {
        const file=input.files?.[0];
        if (!file) { resolve(null); return; }
        if (file.size>1_000_000) throw new Error('Arquivo excede 1 MB.');
        resolve(readProject(await file.text()));
      } catch(error) { reject(error); }
    };
    input.click();
  });
}
export async function confirmDiscard(): Promise<boolean> {
  return window.bodyworks ? window.bodyworks.confirmDiscard() : window.confirm('Descartar as alterações sem salvar em arquivo?');
}
