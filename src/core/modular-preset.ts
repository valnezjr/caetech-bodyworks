import {buildAssembly,initialAssembly} from './assembly-model.ts';
import {createProject,parseProject} from './project.ts';
import {parseModularBody} from './modular-body.ts';
import type {ModularBody,Point3} from './modular-body.ts';
export function createModularFrontProject(){
 const xs=[-1300,-1080,-750,-350,100,650],zs=[[0,280,480,660,850,980,950],[0,300,500,680,900,1000,970],[0,300,510,690,930,1000,970],[0,270,500,680,930,1000,960],[0,260,500,660,920,1000,950],[0,260,520,650,900,1000,940]],ys=[[260,250,245,270,290,260,100],[320,310,290,470,530,500,110],[380,360,325,660,730,700,120],[450,410,350,760,805,780,130],[500,460,375,740,780,760,135],[560,530,430,640,700,660,140]],labels=['Centro do nariz','Borda do nariz','Fundo do canal','Borda interna do para-lama','Crista do para-lama','Borda externa do para-lama','Base lateral'];
 const b:ModularBody={version:1,mirror:true,thickness:3,nodes:[],edges:[],patches:[],modules:[{id:'nose',name:'Nariz',enabled:true,connection:'joined',offset:[0,0,0]},{id:'channel',name:'Canais',enabled:true,connection:'joined',offset:[0,0,0]},{id:'fender',name:'Para-lamas',enabled:true,connection:'joined',offset:[0,0,0]}]};
 const at=(i:number,j:number):Point3=>[xs[i],ys[i][j],zs[i][j]],id=(i:number,j:number)=>`n-${i}-${j}`;
 for(let i=0;i<xs.length;i++)for(let j=0;j<labels.length;j++)b.nodes.push({id:id(i,j),name:`${labels[j]} · ${i+1}`,position:at(i,j)});
 const tangent=(i:number,j:number,along:boolean):Point3=>{
  const k=along?i:j,last=along?xs.length-1:labels.length-1,point=(n:number)=>along?at(n,j):at(i,n),before=point(Math.max(0,k-1)),center=point(k),after=point(Math.min(last,k+1));
  return center.map((v,axis)=>{if(k===0)return after[axis]-v;if(k===last)return v-before[axis];const a=v-before[axis],c=after[axis]-v;return a*c<=0?0:2*a*c/(a+c);}) as Point3;
 };
 for(let i=0;i<xs.length;i++)for(let j=0;j<labels.length;j++)for(const along of [true,false]){
  if(along?i===xs.length-1:j===labels.length-1)continue;
  const a=at(i,j),ni=i+(along?1:0),nj=j+(along?0:1),c=at(ni,nj),da=tangent(i,j,along),dc=tangent(ni,nj,along);
  b.edges.push({id:`${along?'l':'t'}-${i}-${j}`,name:along?`${labels[j]} · trecho ${i+1}`:`Travessa ${i+1} · faixa ${j+1}`,start:id(i,j),end:id(ni,nj),handles:[a.map((v,k)=>v+da[k]/3) as Point3,c.map((v,k)=>v-dc[k]/3) as Point3],axis:along?'along':'across',join:'smooth'});
 }
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<labels.length-1;j++)b.patches.push({id:`patch-${i}-${j}`,name:`${labels[j]} · superfície ${i+1}`,module:j===0?'nose':j<3?'channel':'fender',u0:`t-${i}-${j}`,u1:`t-${i+1}-${j}`,v0:`l-${i}-${j}`,v1:`l-${i}-${j+1}`,material:0});
 return parseProject({...createProject(),name:'Frente modular · nariz, canais e para-lamas',length:3200,wheelbase:1800,frontOverhang:700,wheelArches:{enabled:false,radius:350,depth:260},modularBody:parseModularBody(b)});
}

/** Base pequena e neutra: um único volume, com as três bordas de montagem livres. */
export function createModularVolumeProject(){
 const body:ModularBody={version:1,mirror:true,thickness:3,nodes:[],edges:[],patches:[],modules:[{id:'base',name:'Volume principal',enabled:true,connection:'joined',offset:[0,0,0]}]};
 const xs=[-600,0,600],profile:Point3[]=[[0,650,0],[0,620,750],[0,150,750]];
 const point=(i:number,j:number):Point3=>[xs[i],profile[j][1],profile[j][2]],nid=(i:number,j:number)=>`base-n${i}-${j}`;
 for(let i=0;i<xs.length;i++)for(let j=0;j<profile.length;j++){
  body.nodes.push({id:nid(i,j),name:`Perfil ${i+1} · ponto ${j+1}`,position:point(i,j)});
  for(const along of [true,false]){
   const ni=i+(along?1:0),nj=j+(along?0:1);if(ni>=xs.length||nj>=profile.length)continue;
   const a=point(i,j),b=point(ni,nj);
   body.edges.push({id:`base-${along?'l':'t'}${i}-${j}`,name:'Borda do volume',start:nid(i,j),end:nid(ni,nj),axis:along?'along':'across',join:'crease',handles:[a.map((v,k)=>v+(b[k]-v)/3) as Point3,a.map((v,k)=>v+2*(b[k]-v)/3) as Point3]});
  }
 }
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<profile.length-1;j++)body.patches.push({id:`base-p${i}-${j}`,module:'base',name:'Superfície principal',u0:`base-t${i}-${j}`,u1:`base-t${i+1}-${j}`,v0:`base-l${i}-${j}`,v1:`base-l${i}-${j+1}`,material:0});
 return parseProject({...createProject(),name:'Composição modular',wheelArches:{enabled:false,radius:350,depth:260},modularBody:body});
}


export function createGuidedAssemblyProject(){
 const assembly=initialAssembly();
 return parseProject({...createProject(),name:'Carroceria 01',length:assembly.length,wheelbase:assembly.wheelbase,frontOverhang:(assembly.length-assembly.wheelbase)/2,wheelArches:{enabled:false,radius:350,depth:260},modularBody:buildAssembly(assembly)});
}
