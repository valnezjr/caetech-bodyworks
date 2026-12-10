import type {ModularBody,Point3} from './modular-body.ts';
export type AssemblyKind='nose'|'cabin'|'tail'|'compartment'|'front-fenders'|'rear-fenders'|'pontoon'|'channel'|'sill'|'cover'|'blade'|'diffuser'|'spoiler';
export interface AssemblyPart {kind:AssemblyKind;length:number;height:number;width:number}
export interface AssemblyConfig {silhouette:AssemblyPresetId;version:1;length:number;width:number;wheelbase:number;height:number;clearance:number;cabinPosition:number;glazing:boolean;wheelRadius:number;wheelOpenings:boolean;parts:AssemblyPart[]}
export const assemblyBaseId='body-base';
export const assemblyStations=64;
export const assemblyProfileCount=7;
export const assemblyCatalog:readonly (AssemblyPart&{name:string;target:string;group:string})[]=[
 {kind:'nose',name:'Frente',target:'Extremidade dianteira da carroceria',group:'Carroceria',length:950,height:170,width:1350},
 {kind:'cabin',name:'Cabine',target:'Sobre a região central, entre os eixos',group:'Carroceria',length:2200,height:560,width:1250},
 {kind:'tail',name:'Traseira',target:'Extremidade traseira da carroceria',group:'Carroceria',length:900,height:100,width:1550},
 {kind:'compartment',name:'Compartimento traseiro',target:'Atrás da cabine, sobre a carroceria',group:'Carroceria',length:950,height:160,width:1500},
 {kind:'front-fenders',name:'Para-lamas dianteiros',target:'Ao redor do eixo dianteiro, dos dois lados',group:'Laterais',length:1150,height:80,width:140},
 {kind:'rear-fenders',name:'Para-lamas traseiros',target:'Ao redor do eixo traseiro, dos dois lados',group:'Laterais',length:1250,height:90,width:180},
 {kind:'pontoon',name:'Pontões',target:'Nas laterais, entre os eixos',group:'Laterais',length:1800,height:70,width:160},
 {kind:'channel',name:'Canais',target:'Nas laterais do capô, à frente da cabine',group:'Laterais',length:1100,height:65,width:120},
 {kind:'sill',name:'Saias laterais',target:'Na borda inferior, entre os eixos',group:'Laterais',length:2300,height:45,width:80},
 {kind:'cover',name:'Cobertura traseira',target:'Sobre a parte traseira, atrás da cabine',group:'Acabamento',length:1100,height:100,width:1300},
 {kind:'blade',name:'Lâmina dianteira',target:'Na borda inferior da frente',group:'Acabamento',length:450,height:35,width:80},
 {kind:'diffuser',name:'Difusor',target:'No assoalho traseiro',group:'Acabamento',length:650,height:90,width:1400},
 {kind:'spoiler',name:'Spoiler',target:'Na borda superior da traseira',group:'Acabamento',length:450,height:110,width:1450},
];
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const smooth=(v:number)=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
const bump=(x:number,center:number,span:number)=>{const q=Math.abs(x-center)/Math.max(.001,span/2);return q>=1?0:(1-q*q)**2;};
export function parseAssembly(value:unknown):AssemblyConfig{
 const fail=():never=>{throw new Error('Montagem do carro inválida. Confira dimensões e peças.');};
 if(!value||typeof value!=='object')return fail();const c={...(value as AssemblyConfig),silhouette:(value as AssemblyConfig).silhouette??'sedan'};
 const valid=(n:number,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
 if(!['sedan','hatchback','coupe','van'].includes(c.silhouette)||c.version!==1||typeof c.glazing!=='boolean'||typeof c.wheelOpenings!=='boolean'||!valid(c.wheelRadius,250,420)||!valid(c.clearance,60,250)||!valid(c.cabinPosition,.32,.7)||!valid(c.length,2500,6500)||!valid(c.width,1200,2600)||!valid(c.height,450,1000)||!valid(c.wheelbase,1400,c.length-Math.max(900,2*(c.wheelRadius+120)))||!Array.isArray(c.parts)||c.parts.length>assemblyCatalog.length)return fail();
 const kinds=new Set<string>();
 for(const p of c.parts){if(!p||!assemblyCatalog.some(t=>t.kind===p.kind)||kinds.has(p.kind)||!valid(p.length,200,4000)||!valid(p.height,10,1000)||!valid(p.width,10,2600))return fail();kinds.add(p.kind);}
 return {silhouette:c.silhouette,version:1,length:c.length,width:c.width,height:c.height,clearance:c.clearance,cabinPosition:c.cabinPosition,glazing:c.glazing,wheelRadius:c.wheelRadius,wheelOpenings:c.wheelOpenings,wheelbase:c.wheelbase,parts:c.parts.map(p=>({kind:p.kind,length:p.length,height:p.height,width:p.width}))};
}
export function initialAssembly():AssemblyConfig{return {silhouette:'sedan',version:1,length:4400,width:1800,wheelbase:2700,height:740,clearance:150,cabinPosition:.51,glazing:true,wheelRadius:330,wheelOpenings:true,parts:assemblyCatalog.filter(p=>['nose','cabin','tail'].includes(p.kind)).map(({kind,length,height,width})=>({kind,length,height,width}))};}
export function assemblyDimensions(body:ModularBody,id:string):Point3|null{
 const c=body.assembly;if(!c)return null;
 if(id===assemblyBaseId)return [c.length,c.height,c.width];
 const p=c.parts.find(p=>p.kind===id);return p?[p.length,p.height,p.width]:null;
}
export function buildAssembly(input:AssemblyConfig):ModularBody{
 const config=parseAssembly(input),c=config,half=c.width/2,front=.5-c.wheelbase/(2*c.length),rear=.5+c.wheelbase/(2*c.length);
 const body:ModularBody={version:1,mirror:true,thickness:3,assembly:config,nodes:[],edges:[],patches:[],modules:[{id:assemblyBaseId,name:'Carroceria',enabled:true,connection:'joined',offset:[0,0,0]},...c.parts.map(p=>({id:p.kind,name:assemblyCatalog.find(t=>t.kind===p.kind)!.name,enabled:true,connection:'joined' as const,offset:[0,0,0] as Point3}))]};
 function influence(p:AssemblyPart,t:number,j:number){
  const length=p.length/c.length;
  switch(p.kind){
   case 'nose':return (1-smooth(t/length))*(j<4?1:.3);
   case 'tail':return (1-smooth((1-t)/length))*(j<4?1:.3);
   case 'cabin':{const start=c.cabinPosition-length/2,end=c.cabinPosition+length/2;return smooth((t-start)/.12)*(1-smooth((t-end+.12)/.12))*([1,1,.18,0,0,0,0][j]);}
   case 'front-fenders':return bump(t,front,length)*([0,.15,1,1,.5,.05,0][j]);
   case 'rear-fenders':return bump(t,rear,length)*([0,.15,1,1,.5,.05,0][j]);
   case 'pontoon':return bump(t,.51,length)*([0,0,.25,1,1,.35,0][j]);
   case 'channel':return bump(t,.24,length)*([0,.4,1,.25,0,0,0][j]);
   case 'sill':return bump(t,.51,length)*([0,0,0,.05,.5,1,.15][j]);
   case 'compartment':case 'cover':return bump(t,.83,length)*([1,1,.5,.1,0,0,0][j]);
   case 'blade':return (1-smooth(t/length))*([0,0,0,.05,.2,1,.5][j]);
   case 'diffuser':return (1-smooth((1-t)/length))*([0,0,0,0,.1,.5,1][j]);
   case 'spoiler':return (1-smooth((1-t)/length))*([1,1,.6,.1,0,0,0][j]);
  }
 }
 function at(i:number,j:number):Point3{
  const t=i/assemblyStations;
  const floor=c.clearance,span=c.height-floor,ys=[c.height,c.height-30,floor+span*.81,floor+span*.66,floor+span*.28,floor+5,floor],zs=[0,half*.57,half*.89,half,half*.99,half*.94,0];
  let y=ys[j],z=zs[j];
  for(const p of c.parts){const w=influence(p,t,j);if(!w)continue;
   if(p.kind==='nose'||p.kind==='tail'){if(j<4)y-=Math.min(p.height,c.height-300)*w*(ys[j]-floor)/span;z*=1-(1-clamp(p.width/c.width,.5,1.2))*w;}
   else if(p.kind==='cabin'){y+=p.height*w;if(j===1)z+=((p.width/2)-z)*w;}
   else if(p.kind==='channel'){y-=p.height*w;}
   else if(p.kind==='diffuser'){y+=p.height*w;}
   else if(p.kind==='sill'||p.kind==='blade'){y-=p.height*w;z+=p.width*w;}
   else {if(p.kind!=='front-fenders'&&p.kind!=='rear-fenders')y+=p.height*w;if(p.kind==='front-fenders'||p.kind==='rear-fenders'||p.kind==='pontoon')z+=p.width*w;}
  }
  if(c.wheelOpenings){
   const x=(t-.5)*c.length,r=c.wheelRadius+50;
   const arch=(center:number)=>{const d=Math.abs(x-center);if(d<=r)return c.wheelRadius+Math.sqrt(Math.max(0,r*r-d*d));return floor+(c.wheelRadius-floor)*(1-smooth((d-r)/40));};
   const opening=Math.max(arch(-c.wheelbase/2),arch(c.wheelbase/2));
   if(j===1)y=Math.max(y,opening+35);
   if(j===2)y=Math.max(y,opening+45);
   if(j===3)y=Math.max(y,opening+25);
   if(j===4)y=opening;
   if(j===5){y=opening;z=Math.min(z,half-260);}
  }
  for(const p of c.parts)if(p.kind==='front-fenders'||p.kind==='rear-fenders')y+=p.height*influence(p,t,j);
  // Os dois meridianos permanecem no plano de simetria.
  if(j===0||j===assemblyProfileCount-1)z=0;
  return [(t-.5)*c.length,y,z];
 }
 const nodeId=(i:number,j:number)=>`car-n${i}-${j}`,edgeId=(i:number,j:number,along:boolean)=>`car-${along?'l':'t'}${i}-${j}`;
 const owners=(t:number,j:number)=>{
  let best=assemblyBaseId,score=.12;
  for(const p of c.parts){const w=(influence(p,t,j)+influence(p,t,j+1))/2;if(w>score){score=w;best=p.kind;}}
  return best;
 };
 for(let i=0;i<=assemblyStations;i++)for(let j=0;j<assemblyProfileCount;j++)body.nodes.push({id:nodeId(i,j),name:`Perfil ${i+1} · ponto ${j+1}`,position:at(i,j)});
 const tangent=(i:number,j:number,along:boolean):Point3=>{
  const index=along?i:j,last=along?assemblyStations:assemblyProfileCount-1,a=along?at(Math.max(0,i-1),j):at(i,Math.max(0,j-1)),p=at(i,j),b=along?at(Math.min(assemblyStations,i+1),j):at(i,Math.min(assemblyProfileCount-1,j+1));
  return p.map((v,k)=>{if(!along&&(index===0||index===last)&&k===1)return 0;if(index===0)return b[k]-v;if(index===last)return v-a[k];const l=v-a[k],r=b[k]-v;return l*r<=0?0:2*l*r/(l+r);}) as Point3;
 };
 for(let i=0;i<=assemblyStations;i++)for(let j=0;j<assemblyProfileCount;j++)for(const along of [true,false]){
  const ni=i+(along?1:0),nj=j+(along?0:1);if(ni>assemblyStations||nj>=assemblyProfileCount)continue;
  const a=at(i,j),b=at(ni,nj),da=tangent(i,j,along),db=tangent(ni,nj,along);
  body.edges.push({id:edgeId(i,j,along),name:along?'Perfil longitudinal':'Perfil transversal',start:nodeId(i,j),end:nodeId(ni,nj),handles:[a.map((v,k)=>v+da[k]/3) as Point3,b.map((v,k)=>v-db[k]/3) as Point3],axis:along?'along':'across',join:'smooth'});
 }
 const cabin=c.parts.find(p=>p.kind==='cabin');
 for(let i=0;i<assemblyStations;i++)for(let j=0;j<assemblyProfileCount-1;j++){
  const t=(i+.5)/assemblyStations,cabinWeight=cabin?influence(cabin,t,0):0,start=cabin?c.cabinPosition-cabin.length/c.length/2:0,end=cabin?c.cabinPosition+cabin.length/c.length/2:0;
  const glazing=c.glazing&&cabinWeight>.22&&((j===1&&Math.abs(t-c.cabinPosition)>.027)||(j===0&&(t<start+.12||t>end-.12)));
  body.patches.push({id:`car-p${i}-${j}`,name:glazing?'Vidro':'Superfície do carro',module:owners(t,j),u0:edgeId(i,j,false),u1:edgeId(i+1,j,false),v0:edgeId(i,j,true),v1:edgeId(i,j+1,true),material:glazing?4:0});
 }
 // Um modificador de pequena influência continua selecionável por sua região física.
 for(const p of c.parts)if(!body.patches.some(q=>q.module===p.kind)){
  let target=body.patches[0],score=-Infinity;
  for(let i=0;i<assemblyStations;i++)for(let j=0;j<assemblyProfileCount-1;j++){const w=influence(p,(i+.5)/assemblyStations,j);if(w>score&&body.patches[i*(assemblyProfileCount-1)+j].module!==p.kind){score=w;target=body.patches[i*(assemblyProfileCount-1)+j];}}
  target.module=p.kind;
 }
 return body;
}
/** Regenera a montagem conservando os offsets locais de pontos e alças. */
export function updateAssembly(source:ModularBody,config:AssemblyConfig):ModularBody{
 if(!source.assembly)throw new Error('Este estudo usa o editor anterior. Inicie uma montagem guiada para usar regiões do carro.');
 const adjusted={...config,wheelbase:Math.min(config.wheelbase,config.length-Math.max(900,2*(config.wheelRadius+120))),parts:config.parts.map(p=>p.kind==='cabin'?{...p,length:Math.min(p.length,config.length*.85),width:Math.min(p.width,config.width-160)}:p)};
 const old=buildAssembly(source.assembly),next=buildAssembly(adjusted),oldNodes=new Map(old.nodes.map(n=>[n.id,n])),authoredNodes=new Map(source.nodes.map(n=>[n.id,n])),oldEdges=new Map(old.edges.map(e=>[e.id,e])),authoredEdges=new Map(source.edges.map(e=>[e.id,e]));
 for(const n of next.nodes){const a=authoredNodes.get(n.id),b=oldNodes.get(n.id);if(a&&b)n.position=n.position.map((v,k)=>v+(a.position[k]-b.position[k])) as Point3;}
 for(const e of next.edges){const a=authoredEdges.get(e.id),b=oldEdges.get(e.id);if(a&&b){e.handles=e.handles.map((p,h)=>p.map((v,k)=>v+(a.handles[h][k]-b.handles[h][k])) as Point3) as [Point3,Point3];if(a.join!==b.join)e.join=a.join;}}
 for(const m of next.modules){const old=source.modules.find(o=>o.id===m.id);if(old)m.name=old.name;}
 return next;
}
export function resizeAssemblyModule(source:ModularBody,id:string,axis:0|1|2,size:number):ModularBody{
 const c=source.assembly!;
 if(id===assemblyBaseId){const key=(['length','height','width'] as const)[axis];return updateAssembly(source,{...c,[key]:size,wheelbase:key==='length'?Math.min(c.wheelbase,size-900):c.wheelbase});}
 const part=c.parts.find(p=>p.kind===id);if(!part)throw new Error('Selecione uma peça do carro.');
 const key=(['length','height','width'] as const)[axis];
 return updateAssembly(source,{...c,parts:c.parts.map(p=>p.kind===id?{...p,[key]:size}:p)});
}


export type AssemblyPresetId='sedan'|'hatchback'|'coupe'|'van';
export const assemblyPresets:readonly {id:AssemblyPresetId;name:string}[]=[{id:'sedan',name:'Sedã'},{id:'hatchback',name:'Hatchback'},{id:'coupe',name:'Cupê'},{id:'van',name:'Van'}];
export function assemblyPreset(id:AssemblyPresetId):AssemblyConfig{
 const c=initialAssembly();c.silhouette=id;
 if(id==='hatchback'){c.length=4050;c.wheelbase=2550;c.cabinPosition=.61;c.parts=c.parts.map(p=>p.kind==='cabin'?{...p,length:2750,height:700,width:1320}:p.kind==='tail'?{...p,length:450,height:40}:p);}
 if(id==='coupe'){c.length=4500;c.wheelbase=2700;c.height=660;c.cabinPosition=.54;c.parts=c.parts.map(p=>p.kind==='cabin'?{...p,length:2400,height:510,width:1190}:p);}
 if(id==='van'){c.length=4800;c.wheelbase=3000;c.height=600;c.cabinPosition=.585;c.parts=c.parts.map(p=>p.kind==='cabin'?{...p,length:3750,height:950,width:1550}:p.kind==='nose'?{...p,length:500,height:80}:p.kind==='tail'?{...p,length:300,height:20}:p);}
 return parseAssembly(c);
}
