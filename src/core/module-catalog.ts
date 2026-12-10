import {parseModularBody} from './modular-body.ts';
import type {ModularBody,Point3,BodyEdge} from './modular-body.ts';
export type ModuleSlot='front'|'rear'|'side';
export interface ModuleTemplate {id:string;name:string;group:string;description:string;slot:ModuleSlot;length:number;rise:number;taper:number;endRise:number}
/** Formas paramétricas iniciais. Nenhuma representa abertura, interior ou acessório funcional. */
export const moduleCatalog:readonly ModuleTemplate[]=[
 {id:'volume',name:'Volume / extensão',group:'Estrutura',description:'Prolonga o volume selecionado, mantendo a seção de encaixe.',slot:'rear',length:500,rise:0,taper:1,endRise:0},
 {id:'nose',name:'Nariz',group:'Estrutura',description:'Prolongamento dianteiro com ponta mais baixa e estreita.',slot:'front',length:650,rise:30,taper:.65,endRise:-80},
 {id:'tail',name:'Cauda',group:'Estrutura',description:'Prolongamento traseiro afilado.',slot:'rear',length:800,rise:30,taper:.7,endRise:-80},
 {id:'cabin',name:'Cabine / canopy',group:'Estrutura',description:'Volume elevado com entrada e saída abauladas. Vidros são uma etapa posterior.',slot:'rear',length:1500,rise:500,taper:.9,endRise:0},
 {id:'compartment',name:'Compartimento traseiro',group:'Estrutura',description:'Cobertura traseira elevada. Não gera caçamba oca.',slot:'rear',length:900,rise:160,taper:1,endRise:0},
 {id:'fender',name:'Para-lama',group:'Laterais',description:'Expansão lateral abaulada, espelhada do outro lado. Não recorta a roda.',slot:'side',length:300,rise:160,taper:1,endRise:-30},
 {id:'pontoon',name:'Pontão',group:'Laterais',description:'Expansão lateral larga com topo abaulado.',slot:'side',length:450,rise:60,taper:1,endRise:0},
 {id:'channel',name:'Canal',group:'Laterais',description:'Vale entre superfícies. Não abre uma passagem de ar.',slot:'side',length:250,rise:-100,taper:1,endRise:0},
 {id:'sill',name:'Soleira / saia',group:'Laterais',description:'Prolongamento lateral rebaixado.',slot:'side',length:150,rise:-30,taper:1,endRise:-80},
 {id:'cover',name:'Cobertura / carenagem',group:'Acabamento',description:'Superfície alongada e suavemente abaulada.',slot:'rear',length:700,rise:100,taper:.9,endRise:0},
 {id:'blade',name:'Lâmina / splitter',group:'Acabamento',description:'Prolongamento dianteiro curto da borda escolhida; sem função aerodinâmica calculada.',slot:'front',length:180,rise:0,taper:1,endRise:0},
 {id:'diffuser',name:'Difusor',group:'Acabamento',description:'Prolongamento traseiro ascendente; escolha uma borda inferior.',slot:'rear',length:350,rise:0,taper:1,endRise:100},
 {id:'spoiler',name:'Spoiler',group:'Acabamento',description:'Terminação traseira curta e elevada. Aerofólio com suportes permanece futuro.',slot:'rear',length:180,rise:35,taper:1,endRise:80},
];
const slotLabel={front:'dianteira',rear:'traseira',side:'lateral externa'};
export function moduleAttachment(body:ModularBody,id:string,slot:ModuleSlot):{edges:BodyEdge[];reason:string}{
 const module=body.modules.find(m=>m.id===id);
 if(!module?.enabled||module.connection!=='joined')return {edges:[],reason:'Selecione um módulo conectado e ativo.'};
 const uses=new Map<string,number>();
 for(const p of body.patches)for(const edge of [p.u0,p.u1,p.v0,p.v1])uses.set(edge,(uses.get(edge)??0)+1);
 const edges=new Map(body.edges.map(e=>[e.id,e])),key=slot==='front'?'u0':slot==='rear'?'u1':'v1';
 const free=body.patches.filter(p=>p.module===id&&uses.get(p[key])===1).map(p=>edges.get(p[key])!).filter(e=>!body.mirror||![e.start,e.end].every(id=>Math.abs(body.nodes.find(n=>n.id===id)!.position[2])<.001));
 return {edges:free,reason:free.length?'':`A borda ${slotLabel[slot]} está ocupada. Selecione o módulo na extremidade ou escolha outra borda.`};
}
export function addCatalogModule(source:ModularBody,id:string,templateId:string,slot?:ModuleSlot):ModularBody{
 if(source.assembly)throw new Error('Use as regiões do carro para adicionar partes neste estudo.');
 const template=moduleCatalog.find(t=>t.id===templateId);
 if(!template)throw new Error('Escolha uma forma do catálogo.');
 const side=slot??template.slot,attachment=moduleAttachment(source,id,side);
 if(!attachment.edges.length)throw new Error(attachment.reason);
 const body=structuredClone(source),nodes=new Map(body.nodes.map(n=>[n.id,n])),edgeIds=new Set(attachment.edges.flatMap(e=>[e.start,e.end]));
 let moduleId=`${template.id}-${body.modules.length}`;while(body.modules.some(m=>m.id===moduleId))moduleId+='-new';
 body.modules.push({id:moduleId,name:template.name,enabled:true,connection:'joined',offset:[0,0,0]});
 const points=[...edgeIds].map(id=>nodes.get(id)!.position),minZ=Math.min(...points.map(p=>p[2])),minY=Math.min(...points.map(p=>p[1])),height=Math.max(...points.map(p=>p[1]))-minY;
 // A borda original é imutável. Três trechos permitem subir/baixar sem deslocar o encaixe.
 const sections=4,translation=(p:Point3,t:number):Point3=>{
  const x=p[0]+(side==='side'?0:(side==='front'?-1:1)*template.length*t);
  const weight=height>1?Math.max(0,Math.min(1,(p[1]-minY)/height)):1;
  const y=p[1]+weight*(template.rise*Math.sin(Math.PI*t)**2+template.endRise*t*t);
  const z=side==='side'?p[2]+template.length*t:minZ+(p[2]-minZ)*(1+(template.taper-1)*t*t);
  return [x,y,z];
 };
 const nodeId=(id:string,row:number)=>row===0?id:`${moduleId}-n${row}-${[...edgeIds].indexOf(id)}`;
 const crossId=(edge:BodyEdge,row:number)=>row===0?edge.id:`${moduleId}-e${row}-${attachment.edges.indexOf(edge)}`;
 for(let row=1;row<=sections;row++){
  const t=row/sections,previous=(row-1)/sections;
  for(const nid of edgeIds){const node=nodes.get(nid)!;body.nodes.push({id:nodeId(nid,row),name:node.name,position:translation(node.position,t)});
   const start=side==='front'?nodeId(nid,row):nodeId(nid,row-1),end=side==='front'?nodeId(nid,row-1):nodeId(nid,row);
   const controls=[1/3,2/3].map(f=>translation(node.position,side==='front'?t+(previous-t)*f:previous+(t-previous)*f)) as [Point3,Point3];
   body.edges.push({id:`${moduleId}-link${row}-${[...edgeIds].indexOf(nid)}`,name:'Transição do módulo',start,end,handles:controls,axis:side==='side'?'across':'along',join:'smooth'});
  }
  for(const edge of attachment.edges){
   body.edges.push({...structuredClone(edge),id:crossId(edge,row),start:nodeId(edge.start,row),end:nodeId(edge.end,row),handles:edge.handles.map(p=>translation(p,t)) as [Point3,Point3]});
   const link=(nid:string)=>`${moduleId}-link${row}-${[...edgeIds].indexOf(nid)}`;
   const before=crossId(edge,row-1),after=crossId(edge,row);
   body.patches.push({id:`${moduleId}-p${row}-${attachment.edges.indexOf(edge)}`,module:moduleId,name:template.name,
    ...(side==='side'?{u0:link(edge.start),u1:link(edge.end),v0:before,v1:after}:{u0:side==='front'?after:before,u1:side==='front'?before:after,v0:link(edge.start),v1:link(edge.end)}),material:0});
  }
 }
 return parseModularBody(body);
}
