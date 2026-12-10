import type { Project, Section } from './project.ts';

export type VisualControl = 'roof' | 'shoulder' | 'width' | 'roofWidth' | 'position';
export const controlLabels:Record<VisualControl,string>={roof:'Teto',shoulder:'Ombro',width:'Largura',roofWidth:'Topo',position:'Posição'};

export function controlAnchor(p:Project,s:Section,kind:VisualControl): {point:[number,number,number];axis:[number,number,number]} {
  const x=(s.t-.5)*p.length,w=s.width/2;
  switch(kind) {
    case 'roof':return {point:[x,s.roof,0],axis:[0,1,0]};
    case 'shoulder':return {point:[x,s.shoulder,w*.94],axis:[0,1,0]};
    case 'width':return {point:[x,p.floor+(s.shoulder-p.floor)*.72,w],axis:[0,0,1]};
    case 'roofWidth':return {point:[x,s.roof-25,w*s.roofRatio],axis:[0,0,1]};
    case 'position':return {point:[x,s.roof+220,0],axis:[1,0,0]};
  }
}

// Delta sobre o eixo do ponto, em milímetros; o snapshot inicial evita deriva.
export function visualEdit(p:Project,id:string,kind:VisualControl,delta:number): Partial<Section> {
  if(!Number.isFinite(delta)) return {};
  const index=p.sections.findIndex(s=>s.id===id),s=p.sections[index];
  if(!s) return {};
  const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
  switch(kind) {
    case 'roof':return {roof:Math.round(clamp(s.roof+delta,Math.max(p.floor+150,s.shoulder+40),2400))};
    case 'shoulder':return {shoulder:Math.round(clamp(s.shoulder+delta,p.floor+60,s.roof-40))};
    case 'width':return {width:Math.round(clamp(s.width+delta*2,300,2600))};
    case 'roofWidth':return {roofRatio:Math.round(clamp(s.roofRatio+delta/(s.width/2),.3,.95)*1000)/1000};
    case 'position':
      if(index===0||index===p.sections.length-1) return {};
      return {t:clamp(Math.round((s.t+delta/p.length)*10000)/10000,p.sections[index-1].t+.015,p.sections[index+1].t-.015)};
  }
}
