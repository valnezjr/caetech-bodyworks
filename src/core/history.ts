import type { Project } from './project.ts';

export interface History { past: Project[]; present: Project; future: Project[]; baseline: Project | null }
export function history(project: Project): History { return { past: [], present: project, future: [], baseline: null }; }
export function begin(h: History): History { return h.baseline ? h : { ...h, baseline: h.present }; }
export function cancel(h: History): History { return h.baseline ? {...h,present:h.baseline,baseline:null} : h; }
export function commit(h: History): History {
  if (!h.baseline) return h;
  if (JSON.stringify(h.baseline) === JSON.stringify(h.present)) return { ...h, baseline: null };
  return { past: [...h.past, h.baseline].slice(-80), present: h.present, future: [], baseline: null };
}
export function change(h: History, project: Project): History {
  if (JSON.stringify(h.present) === JSON.stringify(project)) return h;
  if (h.baseline) return { ...h, present: project };
  return { past: [...h.past, h.present].slice(-80), present: project, future: [], baseline: null };
}
export function undo(h: History): History {
  h = commit(h);
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future], baseline: null };
}
export function redo(h: History): History {
  h = commit(h);
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), baseline: null };
}
