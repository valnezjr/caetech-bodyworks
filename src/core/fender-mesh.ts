import type {Project} from './project.ts';
import type {MeshData} from './geometry.ts';
import {buildMesh,sampleSection,sectionPoints} from './geometry.ts';
import {archCenter,cutoutHeight,fenderGuidePoint,fenderSectionAt,wheelShoulderHeight} from './wheel-design.ts';
import {createBodyProjector} from './body-projection.ts';
import type {BodyProjector} from './body-projection.ts';
import {evaluateBezier} from './bezier.ts';
import {cachedGeometry,withGeometryCache} from './geometry-cache.ts';
import {fenderProfileAt} from './fender-curves.ts';
import type {Axle,WheelDesign} from './wheel-design.ts';

type Point=[number,number,number];
// Referência exclusiva da peça. Nunca substitui vértices da carroceria.
function referenceProject(p:Project):Project{
  return {...p,designBezier:undefined,characterLines:[],wheelArches:{...p.wheelArches,enabled:false},
    sections:p.sections.map(s=>({...s,profileBezier:undefined,profileControls:s.profileControls.map(c=>({...c,dy:0,dz:0}))}))};
}
function widthAt(p:Project,x:number,y:number):number{
  const s=sampleSection(p,Math.max(0,Math.min(1,x/p.length+.5))),points=sectionPoints(p,s);
  for(let i=1;i<6;i++)if(points[i-1][1]>=y&&points[i][1]<=y){
    const a=points[i-1],b=points[i],u=(y-a[1])/(b[1]-a[1]||1);return a[2]+(b[2]-a[2])*u;
  }
  return y>points[0][1]?points[1][2]:points[5][2];
}
// A referência ignora a autoria das rodas. Reutilizá-la entre movimentos evita
// regenerar o body na thread da interface a cada atualização do para-lama.
let broadReference:{key:string;projector:BodyProjector}|undefined;
function broadSurface(p:Project):BodyProjector{
  const reference={...p,characterLines:[],sideWindows:undefined,wheelArches:{...p.wheelArches,enabled:false,axles:undefined}};
  const key=JSON.stringify(reference);
  if(broadReference?.key===key)return broadReference.projector;
  const projector=createBodyProjector(buildMesh(reference));
  broadReference={key,projector};return projector;
}
export function createFenderSurface(p:Project,reference:Project,axle:Axle,d:WheelDesign,side:1|-1,contact:BodyProjector){
  const center=archCenter(p,axle),trace:{x:number;y:number;u:number}[]=[];
  const legs=12,arc=96,steps=24;
  for(let i=0;i<legs;i++)trace.push({x:center-d.width/2,y:p.floor+(d.centerHeight-p.floor)*i/legs,u:0});
  for(let i=0;i<=arc;i++){
    const u=(1-Math.cos(i/arc*Math.PI))/2;
    trace.push({x:center+(u-.5)*d.width,y:Math.max(p.floor,d.centerHeight+cutoutHeight(d,u)),u:i/arc});
  }
  for(let i=1;i<=legs;i++)trace.push({x:center+d.width/2,y:d.centerHeight+(p.floor-d.centerHeight)*i/legs,u:1});
  // O núcleo mantém um deslocamento uniforme; a faixa externa assenta no body.
  let mounting=6,coreZ=0;
  for(let i=0;i<trace.length;i++){const q=trace[i],width=widthAt(reference,q.x,q.y);coreZ=Math.max(coreZ,width);if(i%6===0)mounting=Math.max(mounting,6+widthAt(p,q.x,q.y)-width);}
  const broad=d.fender.followBody?cachedGeometry(p,'fender-broad-surface',()=>broadSurface(p)):undefined;
  const rows=trace.length,stride=steps+1;
  const row=(i:number)=>{
    const lo=Math.max(0,Math.min(rows-1,Math.floor(i))),hi=Math.min(rows-1,lo+1),t=i-lo,a=trace[lo],b=trace[hi];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,u:a.u+(b.u-a.u)*t};
  };
  const frames=new Map<string,{q:ReturnType<typeof row>;ux:number;uy:number;band:number}>();
  const frame=(i:number,contourOverride?:[number,number])=>{
    const key=`${i}:${contourOverride?.join(':')??''}`,known=frames.get(key);if(known)return known;
    const q=row(i),a=row(Math.max(0,i-1)),b=row(Math.min(rows-1,i+1)),length=Math.hypot(b.x-a.x,b.y-a.y)||1;
    const nx=-(b.y-a.y)/length,ny=(b.x-a.x)/length,outer=fenderGuidePoint(d,q.u);
    let band=Math.max(d.lip.width+10,Math.min(350,(center+outer[0]-q.x)*nx+(outer[1]-q.y)*ny+d.fender.influence*.25)*fenderSectionAt(d.fender.sections,q.u,'influence'));
    const contour=contourOverride??evaluateBezier(d.fender.contourBezier,q.u),leg=Math.max(0,Math.min(1,(q.y-p.floor)/(d.centerHeight-p.floor||1)));
    let dx=nx*band+contour[1],dy=ny*band+contour[0]*leg*leg*(3-2*leg);
    const outward=dx*nx+dy*ny;
    if(outward<8){dx+=nx*(8-outward);dy+=ny*(8-outward);}
    band=Math.hypot(dx,dy);const ux=dx/band,uy=dy/band;
    // A peça usa o mesmo ombro autoral do volume integrado. Conferir a
    // altura no X final evita atravessar ombros inclinados ao expandir a faixa.
    const belowShoulder=(radius:number)=>{
      const x=q.x+ux*radius,y=q.y+uy*radius;
      // Arquivos antigos podem ter a abertura acima do ombro. Preservar
      // uma faixa mínima evita colapsar a peça; a interface mantém o aviso.
      return y<=Math.max(q.y+20,wheelShoulderHeight(p,x)-20);
    };
    if(!belowShoulder(band)){
      let lo=0,hi=band;
      for(let iteration=0;iteration<22;iteration++){
        const mid=(lo+hi)/2;if(belowShoulder(mid))lo=mid;else hi=mid;
      }
      band=lo;
    }
    const supported=(radius:number)=>contact.contains(q.x+ux*radius,q.y+uy*radius);
    if(!supported(band)){
      const requested=band;
      for(let step=15;step>=0;step--){
        const radius=requested*step/16;if(!supported(radius))continue;
        let lo=radius,hi=requested*(step+1)/16;
        for(let iteration=0;iteration<14;iteration++){const mid=(lo+hi)/2;if(supported(mid))lo=mid;else hi=mid;}
        band=Math.max(.5,lo-.5);break;
      }
    }
    const value={q,ux,uy,band};frames.set(key,value);return value;
  };
  const sample=(i:number,v:number,profileOverride?:number,contourOverride?:[number,number],layer=0):Point=>{
    const {q,ux,uy,band}=frame(i,contourOverride),innerZ=coreZ;
      const profile=profileOverride??fenderProfileAt(d.fender,q.u,v),projection=d.fender.projection*fenderSectionAt(d.fender.sections,q.u,'projection');
      const lipQ=Math.min(1,v*band/d.lip.width),lipBase=(1-lipQ)**4*(1+4*lipQ),kind=d.lip.style;
      const lip=kind==='rolled'?16*lipQ**2*(1-lipQ)**2:kind==='sharp'?1-lipQ:kind==='chamfered'?Math.min(1,(1-lipQ)*2):kind==='extended'?1-lipQ*lipQ*(3-2*lipQ):lipBase;
      const x=q.x+ux*band*v,y=q.y+uy*band*v;
      const ownZ=(broad?broad(x,y)[2]+6:innerZ+mounting)+projection*profile+d.lip.projection*lip*(kind==='recessed'?-1:1);
      const start=d.fender.joinStart??.6,t=Math.max(0,Math.min(1,(v-start)/(1-start))),blend=t*t*t*(10+t*(-15+6*t));
      const surface=blend?contact(x,y):[x,y,ownZ] as Point;
      const px=x+(surface[0]-x)*blend,py=y+(surface[1]-y)*blend,z=ownZ+(surface[2]+.5-ownZ)*blend-layer*3;
      return [px,py,side*z];
  };
  return {rows,stride,sample,arcRow:(u:number)=>legs+u*arc};
}
export function fenderSurface(p:Project,body:MeshData,axle:Axle,side:1|-1){
  const d=p.wheelArches.axles?.[axle];if(!d)throw new Error('Alargador ausente.');
  return cachedGeometry(p,`fender-surface:${axle}:${side}`,()=>withGeometryCache(()=>createFenderSurface(p,referenceProject(p),axle,d,side,createBodyProjector(body))));
}
function buildPart(p:Project,reference:Project,axle:Axle,d:WheelDesign,side:1|-1,contact:BodyProjector):MeshData{
  const surface=createFenderSurface(p,reference,axle,d,side,contact),{rows,stride}=surface,steps=stride-1;
  const positions:number[]=[],uv:number[]=[],indices:number[]=[],regions:number[]=[];
  for(let layer=0;layer<2;layer++)for(let i=0;i<rows;i++)for(let j=0;j<=steps;j++){
    let point=surface.sample(i,j/steps,undefined,undefined,layer);
    if(layer&&j===0){
      const anchor=contact(point[0],point[1]);
      point=[anchor[0],anchor[1],side*(anchor[2]+.5)];
    }
    positions.push(...point.map(v=>v/1000));uv.push(i/(rows-1),j/steps);
  }
  const layerSize=rows*stride;
  const triangle=(a:number,b:number,c:number,region=0)=>{indices.push(...(side===1?[a,b,c]:[a,c,b]));regions.push(region);};
  for(let i=0;i<rows-1;i++)for(let j=0;j<steps;j++){
    const a=i*stride+j,b=a+stride,c=a+1,e=b+1;
    triangle(a,b,c);triangle(b,e,c);triangle(a+layerSize,c+layerSize,b+layerSize,j===0?1:0);triangle(b+layerSize,c+layerSize,e+layerSize,j===0?1:0);
  }
  const boundary=[...Array.from({length:rows},(_,i)=>i*stride),...Array.from({length:steps},(_,j)=>(rows-1)*stride+j+1),
    ...Array.from({length:rows-1},(_,i)=>(rows-2-i)*stride+steps),...Array.from({length:steps-1},(_,j)=>steps-1-j)];
  for(let i=0;i<boundary.length;i++){const a=boundary[i],b=boundary[(i+1)%boundary.length],region=a%stride===0&&b%stride===0?1:0;triangle(a,a+layerSize,b,region);triangle(b,a+layerSize,b+layerSize,region);}
  return {positions:new Float32Array(positions),indices:new Uint32Array(indices),uv:new Float32Array(uv),regions:new Uint8Array(regions),ringSize:stride,rings:rows};
}
export function buildFenderParts(p:Project,body:MeshData):NonNullable<MeshData['parts']>{
  if(!p.wheelArches.enabled||!Object.values(p.wheelArches.axles??{}).some(d=>d?.enabled&&d.fender.enabled&&d.fender.construction==='separate'))return [];
  const contact=createBodyProjector(body),reference=referenceProject(p),parts:NonNullable<MeshData['parts']>=[];
  for(const axle of ['front','rear'] as const){const d=p.wheelArches.axles?.[axle];
    if(!d?.enabled||!d.fender.enabled||d.fender.construction!=='separate')continue;
    for(const side of [1,-1] as const)parts.push({id:`fender-${axle}-${side}`,name:`Alargador ${axle==='front'?'dianteiro':'traseiro'} ${side===1?'esquerdo':'direito'}`,mesh:buildPart(p,reference,axle,d,side,contact)});
  }
  return parts;
}
