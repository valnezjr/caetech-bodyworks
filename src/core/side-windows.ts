import {validateMesh} from './geometry.ts';
import {weldStoredVertices} from './mesh-weld.ts';
import {rebuildWindowFrames} from './window-frame.ts';
import {partitionWindows} from './window-partition.ts';
import type {Project} from './project.ts';
import type {MeshData} from './geometry.ts';
import {parseBezier} from './bezier.ts';
import type {BezierCurve} from './bezier.ts';
import {contourFromCorners,flattenWindowContour} from './window-contours.ts';
import {pointInPolygon,simplePolygon} from './polygon.ts';
import {uniformWindowRegions} from './window-fairing.ts';
type UV=[number,number];
export const windowMaterialRegions=[
  {regionId:'side-window-trim',semanticSlotId:'Window_Trim',previewMaterial:'plastic',targetSlotId:null},
  {regionId:'side-window-pillars',semanticSlotId:'Window_Pillar',previewMaterial:'paint',targetSlotId:null},
  {regionId:'side-window-glass',semanticSlotId:'Windows',previewMaterial:'glass',targetSlotId:null},
] as const;
export interface SideWindows{
  enabled:boolean;band:'greenhouse'|'lateral';followCabin:boolean;start:number;end:number;count:1|2;
  pillarA:number;pillarB:number;pillarC:number;aRake:number;cRake:number;bPosition:number;
  topInset:number;bottomInset:number;trimWidth:number;
  glassColor:string;opacity:number;roughness:number;trimColor:string;pillarFinish:'paint'|'black';
  recess?:number;flatness?:number;
  corners?:Record<string,UV[]>;
  contours?:Record<string,BezierCurve>;
  materials:typeof windowMaterialRegions;
}
export function createSideWindows(p:Project):SideWindows{
  return {enabled:true,band:'greenhouse',followCabin:true,start:p.layout.cabinStart,end:p.layout.cabinEnd,count:2,
    pillarA:120,pillarB:80,pillarC:150,aRake:180,cRake:140,bPosition:.5,topInset:.16,bottomInset:.18,trimWidth:18,
    glassColor:'#405e70',opacity:.48,roughness:.12,trimColor:'#141b21',pillarFinish:'paint',recess:5,flatness:1,materials:windowMaterialRegions};
}
export function parseSideWindows(value:unknown):SideWindows{
  if(!value||typeof value!=='object')throw new Error('Janelas laterais inválidas.');
  const v=value as SideWindows;
  const n=(x:unknown,min:number,max:number)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw new Error('Parâmetro das janelas fora do limite.');return x;};
  const bool=(x:unknown)=>{if(typeof x!=='boolean')throw new Error('Ativação das janelas inválida.');return x;};
  const color=(x:unknown)=>{if(typeof x!=='string'||!/^#[0-9a-f]{6}$/i.test(x))throw new Error('Cor de material inválida.');return x;};
  if(!['greenhouse','lateral'].includes(v.band)||![1,2].includes(v.count)||!['paint','black'].includes(v.pillarFinish))throw new Error('Configuração de janelas inválida.');
  if(v.materials&&JSON.stringify(v.materials)!==JSON.stringify(windowMaterialRegions))throw new Error('Mapeamento de materiais do SDK ainda não está validado.');
  const start=n(v.start,.03,.85),end=n(v.end,.15,.97);if(end-start<.12)throw new Error('Faixa de janelas muito curta.');
  const corners=v.corners===undefined?undefined:Object.fromEntries(Object.entries(v.corners).map(([id,points])=>{
    if(!['0','1'].includes(id)||!Array.isArray(points)||points.length!==4)throw new Error('Contorno de janela inválido.');
    return [id,points.map(q=>{if(!Array.isArray(q)||q.length!==2)throw new Error('Ponto de janela inválido.');return [n(q[0],-.2,.2),n(q[1],-.2,.2)] as UV;})];
  }));
  const contours=v.contours===undefined?undefined:Object.fromEntries(Object.entries(v.contours).map(([id,value])=>{if(!['0','1'].includes(id))throw new Error('Janela desconhecida.');const curve=parseBezier(value),first=curve.knots[0],last=curve.knots.at(-1)!;if(curve.knots.some(k=>[k.value,k.incoming,k.outgoing].some(q=>q.some(v=>Math.abs(v)>2)))||first.value.some((v,j)=>Math.abs(v-last.value[j])>1e-8))throw new Error('O contorno da janela deve ser fechado.');return [id,curve];}));
  return {enabled:bool(v.enabled),band:v.band,followCabin:bool(v.followCabin),start,end,count:v.count,
    pillarA:n(v.pillarA,35,240),pillarB:n(v.pillarB,25,200),pillarC:n(v.pillarC,35,280),aRake:n(v.aRake,0,400),cRake:n(v.cRake,0,400),bPosition:n(v.bPosition,.25,.75),
    topInset:n(v.topInset,.03,.25),bottomInset:n(v.bottomInset,.03,.25),trimWidth:n(v.trimWidth,3,35),
    glassColor:color(v.glassColor),opacity:n(v.opacity,.08,1),roughness:n(v.roughness,.02,.8),trimColor:color(v.trimColor),pillarFinish:v.pillarFinish,
    ...(v.recess===undefined?{}:{recess:n(v.recess,0,35)}),...(v.flatness===undefined?{}:{flatness:n(v.flatness,0,1)}),...(corners?{corners}:{}),...(contours?{contours}:{}),materials:windowMaterialRegions};
}
function area(poly:UV[]):number{return poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2;}
function inside(point:UV,poly:UV[]):boolean{
  return pointInPolygon(point,poly);
}
function inset(poly:UV[],distance:number):UV[]{
  const sign=area(poly)>0?1:-1,lines=poly.map((a,i)=>{const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);return {a:-dy/length*sign,b:dx/length*sign,c:(-dy*a[0]+dx*a[1])/length*sign+distance};});
  return lines.map((line,i)=>{const previous=lines[(i+lines.length-1)%lines.length],den=previous.a*line.b-line.a*previous.b;return [(previous.c*line.b-line.c*previous.b)/den,(previous.a*line.c-line.a*previous.c)/den];});
}
export function sideWindowRegions(p:Project,ringSize:number,fine=false){
  const w=p.sideWindows!;
  const start=w.followCabin?p.layout.cabinStart:w.start,end=w.followCabin?p.layout.cabinEnd:w.end,span=end-start;
  const a=start+Math.min(w.pillarA/p.length,span*.15),c=end-Math.min(w.pillarC/p.length,span*.15),split=start+span*w.bPosition,b=Math.min(w.pillarB/p.length,span*.12)/2;
  const lower=1-w.bottomInset,upper=w.topInset;
  const frontEnd=w.count===2?split-b:c,rearStart=w.count===2?split+b:a;
  const rakeA=Math.min(w.aRake/p.length,(frontEnd-a)*.45),rakeC=Math.min(w.cRake/p.length,(c-rearStart)*.45);
  const panes:UV[][]=w.count===2?[
    [[a,lower],[frontEnd,lower],[frontEnd,upper],[a+rakeA,upper]],
    [[rearStart,lower],[c,lower],[c-rakeC,upper],[rearStart,upper]],
  ]:[[[a,lower],[c,lower],[c-rakeC,upper],[a+rakeA,upper]]];
  panes.forEach((pane,i)=>pane.forEach((q,j)=>{const offset=w.corners?.[String(i)]?.[j];if(offset){q[0]+=offset[0]*span;q[1]+=offset[1];}}));
  // O acabamento da vedação precisa da mesma precisão com ou sem Refinar.
  panes.forEach((_,i)=>{const curve=w.contours?.[String(i)];if(curve)panes[i]=flattenWindowContour(curve,fine||p.refinement ? .00025 : .0015,fine||p.refinement?5:3).map(([u,v])=>[start+u*span,v]);});
  for(const pane of panes){
    if(pane.length<3||pane.some(q=>q[0]<start+.003||q[0]>end-.003||q[1]<.015||q[1]>.985)||Math.abs(area(pane))<span*.015||!simplePolygon(pane))throw new Error('O contorno da janela cruzaria uma borda ou dobraria sobre si.');
  }
  if(panes.length===2){const separated=panes.some(poly=>poly.some((a,i)=>{const b=poly[(i+1)%poly.length],axis=[b[1]-a[1],a[0]-b[0]],project=(q:UV)=>q[0]*axis[0]+q[1]*axis[1],left=panes[0].map(project),right=panes[1].map(project);return Math.max(...left)+1e-6<Math.min(...right)||Math.max(...right)+1e-6<Math.min(...left);}));if(!separated)throw new Error('As janelas precisam preservar a coluna B.');}
  const nearby=p.sections.filter(s=>s.t>=start&&s.t<=end),sections=nearby.length?nearby:p.sections;
  const height=Math.max(80,sections.reduce((sum,s)=>sum+(w.band==='greenhouse'?s.roof-25-s.shoulder:(s.shoulder-p.floor)*.28),0)/sections.length);
  const first=w.band==='greenhouse'?1:2,base=first*12/ringSize,step=12/ringSize;
  const regions:{id:string;material:number;polygon:UV[]}[]=[];
  for(const side of [1,-1]){
    const map=([t,v]:UV):UV=>[t,side===1?base+v*step:1-base-v*step];
    regions.push({id:`pillars-${side}`,material:3,polygon:[[start,0],[end,0],[end,1],[start,1]].map(q=>map(q as UV))});
    panes.forEach((pane,i)=>{
      const metric=pane.map(([t,v])=>[t*p.length,v*height] as UV),width=Math.min((Math.max(...pane.map(q=>q[0]))-Math.min(...pane.map(q=>q[0])))*p.length,(lower-upper)*height),trim=Math.min(w.trimWidth,width*.12);
      const glass=inset(metric,trim).map(([t,v])=>[t/p.length,v/height] as UV);
      if(!simplePolygon(glass)||glass.some(q=>!inside(q,pane)))throw new Error('A moldura não cabe nesta curva; abra a alça ou reduza sua largura.');
      regions.push({id:`window-trim-${side}-${i}`,material:2,polygon:pane.map(map)});
      regions.push({id:`window-glass-${side}-${i}`,material:4,polygon:glass.map(map)});
    });
  }
  return regions;
}
export function windowOutlines(p:Project,w:SideWindows){
  const start=w.followCabin?p.layout.cabinStart:w.start,end=w.followCabin?p.layout.cabinEnd:w.end,base=(w.band==='greenhouse'?1:2)*12/192;
  return sideWindowRegions({...p,sideWindows:w},192).filter(r=>r.id.startsWith('window-trim-1-')).map(r=>r.polygon.map(([u,v])=>[(u-start)/(end-start),(v-base)/(12/192)] as UV));
}
export function editWindowCorner(p:Project,w:SideWindows,pane:number,corner:number,offset:UV):SideWindows{
  const previous=w.corners?.[String(pane)]??[[0,0],[0,0],[0,0],[0,0]] as UV[];
  const candidate=(f:number)=>{const points=previous.map(q=>[...q] as UV);points[corner]=offset.map((v,j)=>previous[corner][j]+(Math.max(-.2,Math.min(.2,v))-previous[corner][j])*f) as UV;return {...w,corners:{...w.corners,[String(pane)]:points}};};
  const valid=(w:SideWindows)=>{try{windowOutlines(p,w);return true;}catch{return false;}};
  const full=candidate(1);if(valid(full))return full;
  let lo=0,hi=1,best=w;for(let i=0;i<10;i++){const f=(lo+hi)/2,next=candidate(f);if(valid(next)){best=next;lo=f;}else hi=f;}return best;
}
export function windowControlCurves(p:Project):BezierCurve[]{
  const w=p.sideWindows!;return windowOutlines(p,{...w,contours:undefined}).map((points,i)=>w.contours?.[String(i)]??contourFromCorners(points));
}
// O recorte local compartilha pontos das arestas para evitar junções T.
// A moldura é reconstruída depois que o vidro recebe sua própria superfície.
export function applySideWindows(mesh:MeshData,p:Project):MeshData{
  if(!p.sideWindows?.enabled)return mesh;
  let failure:unknown;
  for(const fine of p.refinement?[false]:[true,false])for(const precisionPass of [false,true])try{
  const regions=uniformWindowRegions(p,sideWindowRegions(p,mesh.ringSize,fine),mesh.ringSize);
  const partition=partitionWindows(mesh,regions,precisionPass);
  const positions=Array.from(partition.positions),uv=Array.from(partition.uv),indices=Array.from(partition.indices),materials=Array.from(partition.regions!);
  // Interseções quase coincidentes podem virar lascas ao armazenar Float32.
  // Colapsar sua menor aresta compartilhada preserva o fechamento, ao contrário
  // de simplesmente apagar a face; o deslocamento é limitado a 0,25 mm.
  const stored=new Float32Array(positions),parent=Array.from({length:positions.length/3},(_,i)=>i);
  const root=(id:number):number=>{while(parent[id]!==id){parent[id]=parent[parent[id]];id=parent[id];}return id;};
  let faces=indices,faceMaterials=materials;
  for(let pass=0;pass<8;pass++){
    let changed=false;
    for(let i=0;i<faces.length;i+=3){
      const ia=root(faces[i]),ib=root(faces[i+1]),ic=root(faces[i+2]);if(ia===ib||ib===ic||ia===ic)continue;
      const ax=stored[ia*3],ay=stored[ia*3+1],az=stored[ia*3+2],bx=stored[ib*3]-ax,by=stored[ib*3+1]-ay,bz=stored[ib*3+2]-az,cx=stored[ic*3]-ax,cy=stored[ic*3+1]-ay,cz=stored[ic*3+2]-az;
      if(Math.hypot(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx)>=1e-10)continue;
      const ids=[ia,ib,ic];
      const edges=ids.map((id,j)=>({a:id,b:ids[(j+1)%3],length:Math.hypot(...[0,1,2].map(k=>stored[id*3+k]-stored[ids[(j+1)%3]*3+k]))})).sort((a,b)=>a.length-b.length);
      if(edges[0].length<=.00025){parent[edges[0].b]=edges[0].a;changed=true;}
    }
    if(!changed)break;
    const next:number[]=[],nextMaterials:number[]=[];
    for(let i=0;i<faces.length;i+=3){const ids=faces.slice(i,i+3).map(root);if(new Set(ids).size===3){next.push(...ids);nextMaterials.push(faceMaterials[i/3]);}}
    faces=next;faceMaterials=nextMaterials;
  }
  const result={...mesh,bodyNormals:partition.bodyNormals,positions:stored,uv:new Float32Array(uv),indices:new Uint32Array(faces),regions:new Uint8Array(faceMaterials)};
  const candidate=weldStoredVertices(recessWindows(weldStoredVertices(result,1e-6),p,regions)),issues=validateMesh(candidate);
  if(issues.length)throw new Error(issues.join(' '));return candidate;
  }catch(e){failure=e;}
  throw failure;
}
function recessWindows(mesh:MeshData,p:Project,regions:ReturnType<typeof sideWindowRegions>):MeshData{
  const w=p.sideWindows!,flatness=w.flatness??1,recess=(w.recess??5)/1000;
  if(flatness===0&&recess===0)return mesh;
  const positions=mesh.positions.slice(),glassPlanes:NonNullable<MeshData['glassPlanes']>=[];
  for(const glass of regions.filter(r=>r.material===4)){
    const glassIds=new Set<number>();
    for(let i=0;i<mesh.indices.length;i+=3)if(mesh.regions?.[i/3]===4){const ids=Array.from(mesh.indices.subarray(i,i+3)),center=ids.reduce((q,id)=>[q[0]+mesh.uv[id*2]/3,q[1]+mesh.uv[id*2+1]/3] as UV,[0,0] as UV);if(inside(center,glass.polygon))ids.forEach(id=>glassIds.add(id));}
    const vertices=[...glassIds];if(vertices.length<3)continue;
    // Ajuste de plano z=ax+by+c por janela: mantém a inclinação da cabine,
    // mas dá ao vidro curvatura própria, independente do abaulamento da chapa.
    const center=[0,1,2].map(j=>vertices.reduce((sum,id)=>sum+mesh.positions[id*3+j],0)/vertices.length);
    let xx=0,xy=0,yy=0,xz=0,yz=0;
    for(const id of vertices){const x=mesh.positions[id*3]-center[0],y=mesh.positions[id*3+1]-center[1],z=mesh.positions[id*3+2]-center[2];xx+=x*x;xy+=x*y;yy+=y*y;xz+=x*z;yz+=y*z;}
    const den=xx*yy-xy*xy;if(Math.abs(den)<1e-14)continue;
    const a=(xz*yy-yz*xy)/den,b=(yz*xx-xz*xy)/den;
    if(flatness===1){const side=center[2]<0?-1:1,length=Math.hypot(a,b,1);glassPlanes.push({polygon:glass.polygon,normal:[-a/length*side,-b/length*side,side/length]});}
    const outward=Math.max(0,...vertices.map(id=>{const x=mesh.positions[id*3],y=mesh.positions[id*3+1],z=mesh.positions[id*3+2];return Math.sign(z)*(center[2]+a*(x-center[0])+b*(y-center[1])-z);}));
    for(const id of vertices){
      const x=mesh.positions[id*3],y=mesh.positions[id*3+1],z=mesh.positions[id*3+2],sign=z<0?-1:1,plane=center[2]+a*(x-center[0])+b*(y-center[1]);
      positions[id*3+2]=sign*Math.max(.06,sign*(z+(plane-z)*flatness)-(recess+outward*flatness));
    }
  }
  return rebuildWindowFrames({...mesh,positions,glassPlanes},regions);
}
