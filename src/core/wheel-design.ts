import type {Project} from './project.ts';
import {parseBezier,evaluateBezier} from './bezier.ts';
import type {BezierCurve} from './bezier.ts';
import {sampleSection,sectionPoints,surfaceAtHeight,wheelSurfacePoint} from './geometry.ts';
import {cachedGeometry} from './geometry-cache.ts';

export const cutoutShapes={circular:'Circular',elliptical:'Elíptico',square:'Quadrado',trapezoidal:'Trapezoidal',polygonal:'Poligonal',asymmetric:'Assimétrico','flat-top':'Topo plano',angular:'Angular',custom:'Personalizado'};
export const fenderStyles={organic:'Orgânico',box:'Box flare',trapezoidal:'Trapezoidal',polygonal:'Poligonal',floating:'Flutuante',asymmetric:'Assimétrico'};
export const fenderProfiles={soft:'Volume suave',hard:'Ombro marcado',wedge:'Cunha',double:'Duplo degrau',concave:'Côncavo',overfender:'Overfender'};
export const lipStyles={sharp:'Aresta',rounded:'Arredondada',chamfered:'Chanfrada',extended:'Estendida',rolled:'Dobrada',recessed:'Rebaixada'};
export type Axle='front'|'rear';
export interface CutoutPoint {u:number;height:number;smooth:boolean}
export interface FenderSection {u:number;projection:number;influence:number;profileBezier?:BezierCurve}
export interface WheelDesign {
  enabled:boolean;shape:keyof typeof cutoutShapes;width:number;height:number;centerHeight:number;offset:number;depth:number;
  points:CutoutPoint[];cutoutBezier?:BezierCurve;
  fender:{construction?:'separate';followBody?:boolean;contourBezier?:BezierCurve;profileBezier?:BezierCurve;preserveRim?:boolean;joinStart?:number;enabled:boolean;style:keyof typeof fenderStyles;profile:keyof typeof fenderProfiles;
    integration:'integrated'|'defined'|'overlaid'|'extended';projection:number;width:number;height:number;influence:number;softness?:number;sections:FenderSection[]};
  lip:{style:keyof typeof lipStyles;width:number;projection:number};
}
export function cutoutPoints(shape:keyof typeof cutoutShapes):CutoutPoint[]{
  const values:Record<keyof typeof cutoutShapes,number[]>={
    circular:[0,.66144,.86603,.96825,1,.96825,.86603,.66144,0],
    elliptical:[0,.66144,.86603,.96825,1,.96825,.86603,.66144,0],
    square:[0,.98,1,1,1,1,1,.98,0],trapezoidal:[0,.75,1,1,1,1,1,.75,0],
    polygonal:[0,.55,.85,1,1,1,.85,.55,0],asymmetric:[0,.8,.97,1,.98,.9,.75,.5,0],
    'flat-top':[0,.75,.98,1,1,1,.98,.75,0],angular:[0,.25,.5,.75,1,.75,.5,.25,0],
    custom:[0,.66144,.86603,.96825,1,.96825,.86603,.66144,0],
  };
  return values[shape].map((height,i)=>({u:i/8,height,smooth:['circular','elliptical','square','asymmetric','custom'].includes(shape)}));
}
export function defaultWheelDesign(radius=380,depth=240):WheelDesign{
  return {enabled:true,shape:'circular',width:radius*2,height:radius,centerHeight:330,offset:0,depth,points:cutoutPoints('circular'),
    fender:{enabled:false,style:'organic',profile:'soft',integration:'integrated',projection:60,width:radius*2+180,height:radius+100,influence:200,softness:.75,
      sections:Array.from({length:7},(_,i)=>({u:i/6,projection:1,influence:1}))},
    lip:{style:'sharp',width:20,projection:0}};
}
export function wheelDesign(p:Project,axle:Axle):WheelDesign{
  return p.wheelArches.axles?.[axle]??defaultWheelDesign(p.wheelArches.radius,p.wheelArches.depth);
}
export function withWheelDesign(p:Project,axle:Axle,design:WheelDesign):Project{
  return {...p,wheelArches:{...p.wheelArches,axles:{...p.wheelArches.axles,[axle]:structuredClone(design)}}};
}
export function parseWheelDesign(value:unknown):WheelDesign{
  const obj=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Configuração do arco inválida.');return v as Record<string,unknown>;};
  const n=(v:unknown,min:number,max:number)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new Error('Parâmetro do arco fora do limite.');return v;};
  const b=(v:unknown)=>{if(typeof v!=='boolean')throw new Error('Ativação do arco inválida.');return v;};
  const choice=<T extends string>(v:unknown,values:Record<T,unknown>):T=>{if(typeof v!=='string'||!Object.hasOwn(values,v))throw new Error('Estilo do arco inválido.');return v as T;};
  const v=obj(value),f=obj(v.fender),lip=obj(v.lip);
  const profileCurve=(value:unknown)=>{
    const curve=parseBezier(value);
    if(curve.basis||curve.knots.some(k=>k.axial||(['value','incoming','outgoing'] as const).some(field=>k[field][1]!==0||k[field][0]<0||k[field][0]>135)))throw new Error('Perfil Bézier do alargador fora do limite.');
    if(curve.knots.at(-1)!.value[0]!==0||f.preserveRim!==false&&curve.knots[0].value[0]!==100)throw new Error('Extremos do perfil do alargador precisam preservar o encaixe.');
    return curve;
  };
  const opening=v.cutoutBezier===undefined?undefined:parseBezier(v.cutoutBezier);
  if(opening&&(opening.basis||opening.knots.some(k=>k.axial||(['value','incoming','outgoing'] as const).some(field=>k[field][1]!==0||k[field][0]<0||k[field][0]>150))||opening.knots[0].value[0]!==0||opening.knots.at(-1)!.value[0]!==0))throw new Error('Curva da abertura fora do limite.');
  const contour=f.contourBezier===undefined?undefined:parseBezier(f.contourBezier);
  if(contour&&(contour.basis||contour.knots.some(k=>k.axial||(['value','incoming','outgoing'] as const).some(field=>k[field].some(v=>Math.abs(v)>120)))))throw new Error('Contorno Bézier do alargador fora do limite.');
  const ordered=<T extends {u:number}>(a:T[],min:number,max:number)=>{if(a.length<min||a.length>max||a[0].u!==0||a.at(-1)!.u!==1||a.some((x,i)=>i>0&&x.u-a[i-1].u<.005))throw new Error('Pontos do arco precisam estar ordenados, sem cruzamentos.');return a;};
  if(!Array.isArray(v.points)||!Array.isArray(f.sections))throw new Error('Pontos do arco ausentes.');
  const points=ordered(v.points.map(p=>{const q=obj(p);return {u:n(q.u,0,1),height:n(q.height,0,1.5),smooth:b(q.smooth)};}),3,41);
  if(points[0].height!==0||points.at(-1)!.height!==0)throw new Error('As pontas do recorte devem terminar nas pernas da abertura.');
  const sections=ordered(f.sections.map(p=>{const q=obj(p);return {u:n(q.u,0,1),projection:n(q.projection,0,2),influence:n(q.influence,.25,2),...(q.profileBezier===undefined?{}:{profileBezier:profileCurve(q.profileBezier)})};}),2,21);
  return {enabled:b(v.enabled),shape:choice(v.shape,cutoutShapes),width:n(v.width,500,1200),height:n(v.height,200,600),centerHeight:n(v.centerHeight,250,500),offset:n(v.offset,-200,200),depth:n(v.depth,100,400),points,...(opening?{cutoutBezier:opening}:{}),
    fender:{...(f.followBody===undefined?{}:{followBody:b(f.followBody)}),...(f.construction===undefined?{}:{construction:choice(f.construction,{separate:1})}),...(contour?{contourBezier:contour}:{}),...(f.profileBezier===undefined?{}:{profileBezier:profileCurve(f.profileBezier)}),...(f.preserveRim===undefined?{}:{preserveRim:b(f.preserveRim)}),...(f.joinStart===undefined?{}:{joinStart:n(f.joinStart,.35,.85)}),enabled:b(f.enabled),style:choice(f.style,fenderStyles),profile:choice(f.profile,fenderProfiles),integration:choice(f.integration,{integrated:1,defined:1,overlaid:1,extended:1}),projection:n(f.projection,0,180),width:n(f.width,500,1800),height:n(f.height,80,900),influence:n(f.influence,40,500),...(f.softness!==undefined?{softness:n(f.softness,0,1)}:{}),sections},
    lip:{style:choice(lip.style,lipStyles),width:n(lip.width,5,80),projection:n(lip.projection,0,40)}};
}
export function cutoutHeight(design:WheelDesign,u:number):number{
  if(design.cutoutBezier)return design.height*evaluateBezier(design.cutoutBezier,u)[0]/100;
  if(design.shape==='circular'||design.shape==='elliptical')return design.height*Math.sqrt(Math.max(0,1-(u*2-1)**2));
  const points=design.points,i=Math.max(0,points.findIndex((p,i)=>i<points.length-1&&u<=points[i+1].u)),a=points[i],b=points[i+1];
  const span=b.u-a.u,t=Math.max(0,Math.min(1,(u-a.u)/span));
  const slope=(j:number)=>(points[j+1].height-points[j].height)/(points[j+1].u-points[j].u);
  const tangent=(j:number)=>{if(!points[j].smooth)return slope(i);if(j===0)return slope(0);if(j===points.length-1)return slope(j-1);const l=slope(j-1),r=slope(j);return l*r<=0?0:2*l*r/(l+r);};
  const h=(2*t**3-3*t*t+1)*a.height+(t**3-2*t*t+t)*span*tangent(i)+(-2*t**3+3*t*t)*b.height+(t**3-t*t)*span*tangent(i+1);
  return design.height*Math.max(Math.min(a.height,b.height),Math.min(Math.max(a.height,b.height),h));
}
// Contorno compartilhado pelo recorte e pelo campo da borda, em milímetros.
// Inclui os nós autorais; a tolerância mede distância à corda, inclusive nas pernas.
export function sampleCutout(design:WheelDesign):{u:number;x:number;y:number}[]{
  return cachedGeometry(design,'sample-cutout',()=>{
    const seeds=[...Array.from({length:25},(_,i)=>(1-Math.cos(i/24*Math.PI))/2),
      ...(design.cutoutBezier?.knots??design.points).map(p=>p.u)].sort((a,b)=>a-b)
      .filter((u,i,a)=>!i||u-a[i-1]>1e-9);
    const at=(u:number)=>({u,x:(u-.5)*design.width,y:cutoutHeight(design,u)});
    const result=[at(0)];
    function split(a:ReturnType<typeof at>,b:ReturnType<typeof at>,depth:number){
      const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
      const error=Math.max(...[.25,.5,.75].map(t=>{const q=at(a.u+(b.u-a.u)*t);return Math.abs(dx*(q.y-a.y)-dy*(q.x-a.x))/(length||1);}));
      if(depth<10&&error>.35){const m=at((a.u+b.u)/2);split(a,m,depth+1);split(m,b,depth+1);}
      else result.push(b);
    }
    for(let i=1;i<seeds.length;i++)split(at(seeds[i-1]),at(seeds[i]),0);
    return result;
  });
}
export function archCenter(p:Project,axle:Axle):number{
  const front=-p.length/2+(p.frontOverhang??(p.length-p.wheelbase)/2);
  return front+(axle==='rear'?p.wheelbase:0)+wheelDesign(p,axle).offset;
}
export function openingHeight(p:Project,axle:Axle,x:number):number{
  const d=wheelDesign(p,axle),u=(x-archCenter(p,axle))/d.width+.5;
  return u<0||u>1||!d.enabled?p.floor:Math.max(p.floor,d.centerHeight+cutoutHeight(d,u));
}
const smooth=(t:number)=>{const q=Math.max(0,Math.min(1,t));return q*q*(3-2*q);};
const smoother=(t:number)=>{const q=Math.max(0,Math.min(1,t));return q*q*q*(10+q*(-15+6*q));};
const bump=(q:number)=>{const t=Math.max(0,Math.min(1,q));return (1-t)**4*(1+4*t);};
function smoothMax(a:number,b:number,k:number){if(k<=0)return Math.max(a,b);const h=Math.max(0,1-Math.abs(a-b)/k);return Math.max(a,b)+h*h*h*k/6;}
function fenderContour(f:WheelDesign['fender'],nx:number,ny:number){
  if(f.style==='asymmetric')nx/=nx<0?1.15:.85;
  const k=(f.softness??.75)*.12;
  if(f.style==='trapezoidal')return smoothMax(ny,Math.abs(nx)+.35*ny,k);
  if(f.style==='polygonal')return smoothMax(smoothMax(ny,Math.abs(nx),k),(Math.abs(nx)+ny)/1.5,k);
  const power=f.style==='box'?6:2;return (Math.abs(nx)**power+ny**power)**(1/power);
}
export function fenderGuidePoint(d:WheelDesign,u:number,boundary=false):[number,number]{
  const f=d.fender,angle=u*Math.PI,nx=-Math.cos(angle),ny=Math.sin(angle),scale=Math.min(f.width/2,f.height);
  const target=1+(boundary?f.influence*(f.integration==='extended'?1.5:1)/scale:0);
  let lo=0,hi=8;for(let i=0;i<22;i++){const r=(lo+hi)/2;if(fenderContour(f,nx*r,ny*r)<target)lo=r;else hi=r;}
  const r=(lo+hi)/2;return [nx*r*f.width/2,d.centerHeight+ny*r*f.height];
}
// Shoulder Line é `widest` no schema: segmento 3, independente da Beltline.
// Todos os caminhos das rodas usam a superfície autoral, inclusive suas alças.
export function wheelShoulderHeight(p:Project,x:number):number{
  return cachedGeometry(p,`wheel-shoulder:${x}`,()=>{
    const t=Math.max(0,Math.min(1,x/p.length+.5));
    return wheelSurfacePoint(p,sampleSection(p,t),3,0)[1];
  });
}
// Ajuste explícito: deixa a crista abaixo do ombro com a faixa necessária à
// transição. Mantém abertura, projeção e autoria do outro eixo.
export function fitFenderToBody(p:Project,axle:Axle):{width:number;height:number}|null{
  const d=wheelDesign(p,axle),width=Math.min(1800,d.width+180),requested=Math.min(900,d.height+100);
  const design={...d,fender:{...d.fender,width,height:requested}};
  let height=requested;
  for(let i=1;i<64;i++){
    const [dx,y]=fenderGuidePoint(design,i/64),fraction=(y-d.centerHeight)/requested;
    if(fraction<.05)continue;
    const t=Math.max(0,Math.min(1,(archCenter(p,axle)+dx)/p.length+.5));
    const shoulder=wheelShoulderHeight(p,(t-.5)*p.length);
    height=Math.min(height,(shoulder-80-d.centerHeight)/fraction);
  }
  return height<80?null:{width,height:Math.floor(height)};
}
export function fenderFalloff(f:WheelDesign['fender'],distance:number,influence:number):number{
  const raw=Math.abs(distance)/influence;if(raw>=1)return 0;
  const q=raw**(1.8-.8*(f.softness??.75)),base=bump(q);
  let weight=base;
  if(f.profile==='hard')weight=1-smoother((q-.25)/.75);
  if(f.profile==='wedge')weight=(base+1-smoother(q))/2;
  if(f.profile==='double')weight=base*(.68+.32*Math.cos(q*Math.PI*2)**2);
  if(f.profile==='concave')weight=base**3;
  if(f.profile==='overfender')weight=1-smoother((q-.62)/.38);
  if(f.style==='floating')weight*=bump(q/.8);
  if(f.integration==='defined')weight=.5*weight+.5*(1-smoother((q-.4)/.6));
  if(f.integration==='overlaid')weight=.3*weight+.7*(1-smoother((q-.75)/.25));
  return weight;
}
export function fenderSectionAt(sections:FenderSection[],u:number,key:'projection'|'influence'):number{
  const i=Math.max(0,sections.findIndex((s,i)=>i<sections.length-1&&u<=sections[i+1].u)),a=sections[i],b=sections[i+1],span=b.u-a.u,t=Math.max(0,Math.min(1,(u-a.u)/span));
  const slope=(j:number)=>(sections[j+1][key]-sections[j][key])/(sections[j+1].u-sections[j].u);
  const tangent=(j:number)=>{if(j===0)return slope(0);if(j===sections.length-1)return slope(j-1);const l=slope(j-1),r=slope(j);return l*r<=0?0:2*l*r/(l+r);};
  return Math.max(Math.min(a[key],b[key]),Math.min(Math.max(a[key],b[key]),(2*t**3-3*t*t+1)*a[key]+(t**3-2*t*t+t)*span*tangent(i)+(-2*t**3+3*t*t)*b[key]+(t**3-t*t)*span*tangent(i+1)));
}
// A caixa e seu para-lama têm uma faixa própria, sem relevo herdado da lateral.
// O campo da chapa volta progressivamente fora dessa faixa.
export function wheelPanelWeight(p:Project,[x,y]:[number,number,number]):number{
  if(!p.wheelArches.enabled)return 1;
  let weight=1;
  for(const axle of ['front','rear'] as const){
    const d=wheelDesign(p,axle);if(!d.enabled)continue;
    const dx=x-archCenter(p,axle),dy=y-d.centerHeight;
    const reach=Math.max(d.width/2+(d.fender.construction==='separate'?60:Math.max(60,d.lip.width+20))+140,d.fender.enabled&&d.fender.construction!=='separate'?d.fender.width/2+d.fender.influence*4:0);
    if(Math.abs(dx)>reach||y<p.floor-80)continue;
    const u=dx/d.width+.5;
    let distance=Infinity;
    if(u>=0&&u<=1&&y<=d.centerHeight+cutoutHeight(d,u))distance=0;
    else for(const [ax,ay,bx,by] of cachedGeometry(d,'panel-contour',()=>Array.from({length:32},(_,i)=>{
      const ua=(1-Math.cos(i/32*Math.PI))/2,ub=(1-Math.cos((i+1)/32*Math.PI))/2;
      return [(ua-.5)*d.width,d.centerHeight+cutoutHeight(d,ua),(ub-.5)*d.width,d.centerHeight+cutoutHeight(d,ub)];
    }))){
      const vx=bx-ax,vy=by-ay,t=Math.max(0,Math.min(1,((dx-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy)));
      distance=Math.min(distance,Math.hypot(dx-ax-t*vx,y-ay-t*vy));
    }
    if(y<=d.centerHeight)distance=Math.min(distance,Math.abs(Math.abs(dx)-d.width/2));
    const band=(d.fender.construction==='separate'?60:Math.max(60,d.lip.width+20));
    const panelDistance=smoothMax(Math.abs(dx)-d.width/2,y-(d.centerHeight+d.height),40);
    let local=Math.min(smoother((distance-band)/140),smoother((panelDistance-band)/140));
    if(d.fender.enabled&&d.fender.construction!=='separate'&&dy>=-200){
      const f=d.fender,scale=Math.min(f.width/2,f.height),contour=fenderContour(f,dx/(f.width/2),Math.max(0,dy)/f.height);
      const reach=f.influence*Math.max(...f.sections.map(s=>s.influence))*(f.integration==='extended'?1.5:1);
      local=Math.min(local,smoother(((contour-1)*scale-reach)/140));
    }
    weight=Math.min(weight,local);
  }
  return weight;
}
export function wheelDesignOffset(p:Project,[x,y,z]:[number,number,number]):number{
  if(!p.wheelArches.enabled||!p.wheelArches.axles||Math.abs(z)<80)return 0;
  const fields=cachedGeometry(p,'wheel-field-supports',()=>{
    return (['front','rear'] as const).flatMap(axle=>{
      const d=p.wheelArches.axles?.[axle];
      if(!d?.enabled||d.fender.construction==='separate')return [];
      const f=d.fender,volume=f.enabled&&f.projection>0,lip=d.lip.projection>0;
      if(!volume&&!lip)return [];
      const influence=f.influence*Math.max(...f.sections.map(s=>s.influence))*(f.integration==='extended'?1.5:1);
      const scale=1+influence/Math.min(f.width/2,f.height),center=archCenter(p,axle);
      const reach=Math.max(volume?f.width/2*scale*(f.style==='asymmetric'?1.15:1):0,lip?d.width/2+d.lip.width:0);
      const low=Math.min(volume?d.centerHeight-200:Infinity,lip?p.floor-d.lip.width:Infinity);
      const high=Math.max(volume?d.centerHeight+f.height*scale:-Infinity,lip?d.centerHeight+d.height*1.5+d.lip.width:-Infinity);
      const contour=lip?sampleCutout(d):[];
      const edges=contour.slice(1).map((b,i)=>{const a=contour[i],dx=b.x-a.x,dy=b.y-a.y;return {x:center+a.x,y:d.centerHeight+a.y,dx,dy,inverse:1/(dx*dx+dy*dy)};});
      return [{axle,d,center,reach,low,high,edges}];
    });
  });
  if(!fields.some(field=>Math.abs(x-field.center)<=field.reach&&y>=field.low&&y<=field.high))return 0;
  const shoulder=wheelShoulderHeight(p,x);
  // O para-lama pertence à lateral; extinguir o campo antes do ombro.
  const shoulderWeight=smoother((shoulder-y)/80);
  if(shoulderWeight===0)return 0;
  let result=0;
  for(const {axle,d,center,reach,low,high,edges} of fields){
    const dx=x-center;if(Math.abs(dx)>reach||y<low||y>high)continue;
    const dy=y-d.centerHeight,f=d.fender;
    let wallWeight=1,lateral=smooth((Math.abs(z)-80)/500);
    if(Math.abs(dx)<=d.width/2&&y<=openingHeight(p,axle,x)+1e-6){
      const height=openingHeight(p,axle,x);
      const edge=surfaceAtHeight(p,sampleSection(p,x/p.length+.5),height).point[2];
      // Retorno reto: a borda externa move, o fundo da caixa permanece no lugar.
      const inner=Math.max(80,edge-d.depth);
      wallWeight=Math.max(0,Math.min(1,(Math.abs(z)-inner)/(edge-inner||1)));
      lateral=smooth((edge-80)/500);
    }
    let amount=0;
    // A crista e seu limite usam sua própria forma, independente do recorte.
    if(f.enabled&&dy>=-200){
      const nx=dx/(f.width/2),ny=Math.max(0,dy)/f.height,contour=fenderContour(f,nx,ny);
      const distance=(contour-1)*Math.min(f.width/2,f.height);
      const u=Math.atan2(Math.max(0,dy),-dx)/Math.PI;
      const influence=f.influence*fenderSectionAt(f.sections,u,'influence')*(f.integration==='extended'?1.5:1);
      amount+=f.projection*fenderSectionAt(f.sections,u,'projection')*fenderFalloff(f,distance,influence)*smoother((dy+200)/160);
    }
    if(d.lip.projection){
      let distance=Infinity;
      // Distância ao contorno e às duas pernas; compartilha a mesma abertura.
      for(const edge of edges){
        const px=x-edge.x,py=y-edge.y,t=Math.max(0,Math.min(1,(px*edge.dx+py*edge.dy)*edge.inverse));
        distance=Math.min(distance,Math.hypot(px-t*edge.dx,py-t*edge.dy));
      }
      if(y<=d.centerHeight)distance=Math.min(distance,Math.hypot(Math.abs(dx)-d.width/2,Math.max(0,p.floor-y)));
      const q=distance/d.lip.width,base=bump(q),kind=d.lip.style;
      const weight=kind==='sharp'?Math.max(0,1-q):kind==='chamfered'?Math.max(0,Math.min(1,(1-q)*2)):kind==='rolled'?16*Math.min(1,q)**2*(1-Math.min(1,q))**2:kind==='extended'?1-smoother(q):base;
      amount+=d.lip.projection*weight*(kind==='recessed'?-1:1);
    }
    result+=amount*wallWeight*lateral;
  }
  const ends=smooth(Math.min(x+p.length/2,p.length/2-x)/100);
  return result*shoulderWeight*ends;
}
