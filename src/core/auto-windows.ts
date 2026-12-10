import {createSideWindows,windowOutlines,parseSideWindows} from './side-windows.ts';
import type {SideWindows} from './side-windows.ts';
import type {Project} from './project.ts';
import {windowSurfacePoint} from './geometry.ts';
import {withGeometryCache} from './geometry-cache.ts';
import {contourFromCorners} from './window-contours.ts';
import {windowSurfaceCoordinates} from './window-fairing.ts';
import type {BezierCurve,Vec2} from './bezier.ts';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function roundedContour(points:Vec2[],length:number,height:number,radius:number):BezierCurve{
  const controls:Vec2[]=[];
  points.forEach((q,i)=>{
    const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length],la=Math.hypot((a[0]-q[0])*length,(a[1]-q[1])*height),lb=Math.hypot((b[0]-q[0])*length,(b[1]-q[1])*height),distance=Math.min(radius,la*.18,lb*.18);
    controls.push([q[0]+(a[0]-q[0])*distance/la,q[1]+(a[1]-q[1])*distance/la],[q[0]+(b[0]-q[0])*distance/lb,q[1]+(b[1]-q[1])*distance/lb]);
  });
  const curve=contourFromCorners(controls);
  points.forEach((q,i)=>{
    const a=curve.knots[i*2],b=curve.knots[i*2+1];a.outgoing=a.value.map((v,j)=>v+(q[j]-v)*2/3) as Vec2;b.incoming=b.value.map((v,j)=>v+(q[j]-v)*2/3) as Vec2;
  });
  curve.knots.at(-1)!.outgoing=[...curve.knots[0].outgoing];return curve;
}
// Desenhar e arredondar no plano lateral físico evita que uma borda reta
// em UV vire uma onda onde a altura/inclinação da cabine muda.
export function roundedWindowContour(p:Project,corners:Vec2[],radius:number):BezierCurve{
  const points=corners.map(q=>windowSurfacePoint(p,q).slice(0,2) as Vec2);
  const mix=(a:Vec2,b:Vec2,t:number):Vec2=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const rounded=points.map((q,i)=>{
    const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
    const la=Math.hypot(a[0]-q[0],a[1]-q[1]),lb=Math.hypot(b[0]-q[0],b[1]-q[1]),d=Math.min(radius,la*.2,lb*.2);
    return {entry:mix(q,a,d/la),corner:q,exit:mix(q,b,d/lb)};
  });
  const handle=(q:Vec2,velocity:Vec2,step:number):Vec2=>{
    const a=windowSurfacePoint(p,q),b=windowSurfacePoint(p,[q[0]+1e-5,q[1]]),c=windowSurfacePoint(p,[q[0],q[1]+1e-5]);
    const ax=(b[0]-a[0])/1e-5,ay=(b[1]-a[1])/1e-5,bx=(c[0]-a[0])/1e-5,by=(c[1]-a[1])/1e-5,den=ax*by-ay*bx;
    if(Math.abs(den)<1e-6)return [...q];
    return [q[0]+(velocity[0]*by-velocity[1]*bx)/den*step,q[1]+(ax*velocity[1]-ay*velocity[0])/den*step];
  };
  for(const tolerance of [.5,1,2,4]){
    const pieces:{first:Vec2;last:Vec2;out:Vec2;incoming:Vec2}[]=[];
    const add=(at:(t:number)=>Vec2,derivative:(t:number)=>Vec2,seed:Vec2)=>{
      const visit=(lo:number,hi:number,depth:number)=>{
        const first=windowSurfaceCoordinates(p,at(lo),seed),last=windowSurfaceCoordinates(p,at(hi),seed),step=(hi-lo)/3;
        const out=handle(first,derivative(lo),step),incoming=handle(last,derivative(hi),-step);
        const error=Math.max(...[.25,.5,.75].map(t=>{
          const v=1-t,q:Vec2=[0,1].map(j=>v*v*v*first[j]+3*v*v*t*out[j]+3*v*t*t*incoming[j]+t*t*t*last[j]) as Vec2;
          const world=windowSurfacePoint(p,q),target=at(lo+(hi-lo)*t);return Math.hypot(world[0]-target[0],world[1]-target[1]);
        }));
        if(error>tolerance&&depth<5){const mid=(lo+hi)/2;visit(lo,mid,depth+1);visit(mid,hi,depth+1);}
        else pieces.push({first,last,out,incoming});
      };
      visit(0,.5,0);visit(.5,1,0);
    };
    rounded.forEach((q,i)=>{
      const next=rounded[(i+1)%rounded.length];
      add(t=>mix(mix(q.entry,q.corner,t),mix(q.corner,q.exit,t),t),t=>[2*((1-t)*(q.corner[0]-q.entry[0])+t*(q.exit[0]-q.corner[0])),2*((1-t)*(q.corner[1]-q.entry[1])+t*(q.exit[1]-q.corner[1]))],corners[i]);
      add(t=>mix(q.exit,next.entry,t),()=>[next.entry[0]-q.exit[0],next.entry[1]-q.exit[1]],corners[i]);
    });
    if(pieces.length>40)continue;
    const curve:BezierCurve={density:0,knots:pieces.map((q,i)=>({u:i/pieces.length,value:q.first,incoming:pieces[(i+pieces.length-1)%pieces.length].incoming,outgoing:q.out}))};
    const first=curve.knots[0];curve.knots.push({...first,u:1,value:[...first.value],incoming:[...first.incoming],outgoing:[...first.outgoing]});return curve;
  }
  throw new Error('O contorno exige mais pontos para acompanhar esta superfície.');
}
/** Ajuste inicial pela faixa real da cabine; o resultado continua sendo autoria Bézier. */
export function autoSideWindows(project:Project):SideWindows{
  return withGeometryCache(()=>{
    const previous=project.sideWindows,defaults=createSideWindows(project),span=(project.layout.cabinEnd-project.layout.cabinStart)*project.length;
    const w:SideWindows={...defaults,trimWidth:8,recess:3,count:previous?.count??2,glassColor:previous?.glassColor??defaults.glassColor,opacity:previous?.opacity??defaults.opacity,roughness:previous?.roughness??defaults.roughness,trimColor:previous?.trimColor??defaults.trimColor,pillarFinish:previous?.pillarFinish??'paint'};
    // Estes limites são a reserva manual; followCabin usa os limites reais,
    // inclusive quando a cabine é mais curta que a faixa manual permitida.
    w.start=clamp(project.layout.cabinStart,.03,.84);w.end=clamp(Math.max(w.start+.125,project.layout.cabinEnd),.15,.97);
    const p={...project,sideWindows:w},height=(u:number)=>Math.max(1,windowSurfacePoint(p,[u,0])[1]-windowSurfacePoint(p,[u,1])[1]);
    const samples=Array.from({length:81},(_,i)=>({u:i/80,height:height(i/80)})),peak=Math.max(...samples.map(q=>q.height));
    if(peak<150||span<550)throw new Error('A cabine precisa de mais altura ou comprimento para gerar janelas automaticamente.');
    const topMargin=clamp(peak*.14,45,85),bottomMargin=clamp(peak*.15,45,85),threshold=topMargin+bottomMargin+90;
    const useful=samples.filter(q=>q.height>=Math.min(peak*.7,threshold));
    const left=Math.max(useful[0].u,clamp(95/span,.025,.1)),right=Math.min(useful.at(-1)!.u,1-clamp(125/span,.04,.13));
    if((right-left)*span<700)w.count=1;
    const split=left+(right-left)*.55,bWidth=clamp(span*.035,60,90)/span;
    w.bPosition=clamp(split,.25,.75);w.pillarB=bWidth*span;w.pillarA=clamp(left*span,35,240);w.pillarC=clamp((1-right)*span,35,280);
    const frontLimit=w.count===2?split-bWidth/2:right,rearLimit=w.count===2?split+bWidth/2:left;
    const upperLeft=clamp(samples.find(q=>q.u>=left&&q.height>=peak*.86)?.u??left+.08,left+.025,frontLimit-.08);
    const upperRight=clamp([...samples].reverse().find(q=>q.u<=right&&q.height>=peak*.7)?.u??right-.07,rearLimit+.08,right-.025);
    const top=(u:number)=>clamp(topMargin/height(u),.08,.32),bottom=(u:number)=>1-clamp(bottomMargin/height(u),.09,.3);
    const outlines:Vec2[][]=w.count===2?[
      [[left,bottom(left)],[frontLimit,bottom(frontLimit)],[frontLimit,top(frontLimit)],[upperLeft,top(upperLeft)]],
      [[rearLimit,bottom(rearLimit)],[right,bottom(right)],[upperRight,top(upperRight)],[rearLimit,top(rearLimit)]],
    ]:[[[left,bottom(left)],[right,bottom(right)],[upperRight,top(upperRight)],[upperLeft,top(upperLeft)]]];
    const nearby=project.sections.filter(s=>s.t>=project.layout.cabinStart&&s.t<=project.layout.cabinEnd),sections=nearby.length?nearby:project.sections,frameHeight=Math.max(80,sections.reduce((sum,s)=>sum+s.roof-25-s.shoulder,0)/sections.length);
    const contours=Object.fromEntries(outlines.map((points,i)=>{
      const curve=roundedContour(points,span,frameHeight,60);
      curve.knots[0].incoming=[...curve.knots.at(-1)!.incoming];return [String(i),curve];
    }));
    let failure:unknown;
    for(const trimWidth of [8,6,4]){
      const fitted={...w,contours,trimWidth};
      try{const parsed=parseSideWindows(fitted);windowOutlines(project,parsed);return parsed;}catch(e){failure=e;}
    }
    throw failure;
  });
}
