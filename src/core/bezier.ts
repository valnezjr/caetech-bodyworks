// Curva cúbica vetorial. Os controles guardam deslocamentos sobre a forma-base.
export type Vec2=[number,number];
export interface BezierKnot {u:number;value:Vec2;incoming:Vec2;outgoing:Vec2;incomingU?:number;outgoingU?:number;axial?:{value:number;incoming:number;outgoing:number}}
export interface BezierCurve {knots:BezierKnot[];density:number;basis?:'physical'}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const mix=(a:Vec2,b:Vec2,t:number):Vec2=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
export function emptyCurve(stations=[0,1]):BezierCurve{return {density:0,knots:stations.map(u=>({u,value:[0,0],incoming:[0,0],outgoing:[0,0]}))};}
export function evaluateBezier(curve:BezierCurve|undefined,u:number):Vec2{
  if(!curve)return [0,0];const knots=curve.knots;
  const index=Math.max(0,Math.min(knots.length-2,knots.findIndex((k,i)=>i<knots.length-1&&u<=knots[i+1].u)));
  const a=knots[index],b=knots[index+1];
  const x1=a.outgoingU??a.u+(b.u-a.u)/3,x2=b.incomingU??b.u-(b.u-a.u)/3;
  let t=Math.max(0,Math.min(1,(u-a.u)/(b.u-a.u)));
  if(a.outgoingU!==undefined||b.incomingU!==undefined){let lo=0,hi=1;for(let i=0;i<48;i++){const v=1-t,x=v*v*v*a.u+3*v*v*t*x1+3*v*t*t*x2+t*t*t*b.u;if(x<u)lo=t;else hi=t;t=(lo+hi)/2;}}
  const p=mix(a.value,a.outgoing,t),q=mix(a.outgoing,b.incoming,t),r=mix(b.incoming,b.value,t);
  return mix(mix(p,q,t),mix(q,r,t),t);
}
// De Casteljau: inserir um controle mantém exatamente a curva existente.
export function refineBezier(curve:BezierCurve):BezierCurve{
  const result:BezierKnot[]=[],knots=curve.knots.map(k=>structuredClone(k));
  for(let i=0;i<knots.length-1;i++){
    const a=knots[i],b=knots[i+1],p=mix(a.value,a.outgoing,.5),q=mix(a.outgoing,b.incoming,.5),r=mix(b.incoming,b.value,.5),s=mix(p,q,.5),t=mix(q,r,.5),v=mix(s,t,.5);
    const x1=a.outgoingU??a.u+(b.u-a.u)/3,x2=b.incomingU??b.u-(b.u-a.u)/3;
    const xp=(a.u+x1)/2,xq=(x1+x2)/2,xr=(x2+b.u)/2,xs=(xp+xq)/2,xt=(xq+xr)/2,xv=(xs+xt)/2;
    a.outgoing=p;b.incoming=r;a.outgoingU=xp;b.incomingU=xr;result.push(a,{u:xv,value:v,incoming:s,outgoing:t,incomingU:xs,outgoingU:xt});
  }
  result.push(knots.at(-1)!);return {...curve,knots:result,density:curve.density+1};
}
export function resizeBezier(curve:BezierCurve,density:number,bounded=true):BezierCurve{
  let result=structuredClone(curve);
  while(result.density<density)result=refineBezier(result);
  // A redução aproxima os trechos removidos, preservando os pontos pares e suas tangentes.
  while(result.density>density){
    const knots=result.knots.filter((_,i)=>i%2===0).map(k=>structuredClone(k));
    for(let i=0;i<knots.length;i++){
      const k=knots[i];k.incoming=k.incoming.map((v,j)=>bounded?clamp(2*v-k.value[j],-1000,1000):2*v-k.value[j]) as Vec2;
      k.outgoing=k.outgoing.map((v,j)=>bounded?clamp(2*v-k.value[j],-1000,1000):2*v-k.value[j]) as Vec2;
      if(k.incomingU!==undefined)k.incomingU=clamp(2*k.incomingU-k.u,knots[i-1]?.u??k.u,k.u);
      if(k.outgoingU!==undefined)k.outgoingU=clamp(2*k.outgoingU-k.u,k.u,knots[i+1]?.u??k.u);
    }
    result={...result,knots,density:result.density-1};
  }
  return result;
}
export function parseBezier(input:unknown):BezierCurve{
  if(!input||typeof input!=='object')throw new Error('Curva Bézier inválida.');
  const curve=input as BezierCurve;
  if(curve.basis!==undefined&&curve.basis!=='physical')throw new Error('Base Bézier inválida.');
  if(!Number.isInteger(curve.density)||curve.density<0||curve.density>2||!Array.isArray(curve.knots)||curve.knots.length<2||curve.knots.length>41)throw new Error('Densidade Bézier inválida.');
  const vector=(v:Vec2):Vec2=>{if(!Array.isArray(v)||v.length!==2||v.some(x=>!Number.isFinite(x)||Math.abs(x)>1000))throw new Error('Alça Bézier fora do limite.');return [v[0],v[1]];};
  const knots=curve.knots.map((k,i)=>{if(!Number.isFinite(k.u)||k.u<0||k.u>1||(i&&k.u<=curve.knots[i-1].u))throw new Error('Ordem dos pontos Bézier inválida.');return {u:k.u,value:vector(k.value),incoming:vector(k.incoming),outgoing:vector(k.outgoing),...(k.axial?{axial:Object.fromEntries(['value','incoming','outgoing'].map(field=>{const value=k.axial![field as keyof typeof k.axial];if(!Number.isFinite(value)||Math.abs(value)>1000)throw new Error('Controle espacial inválido.');return [field,value||0];})) as NonNullable<BezierKnot['axial']>}:{}),...(k.incomingU!==undefined?{incomingU:k.incomingU}:{}),...(k.outgoingU!==undefined?{outgoingU:k.outgoingU}:{})};});
  if(knots[0].u!==0||knots.at(-1)!.u!==1)throw new Error('Extremos Bézier inválidos.');
  for(let i=0;i<knots.length;i++){const k=knots[i];if(k.incomingU!==undefined&&(!Number.isFinite(k.incomingU)||k.incomingU<(knots[i-1]?.u??k.u)-1e-8||k.incomingU>k.u+1e-8))throw new Error('Alça de entrada inválida.');if(k.outgoingU!==undefined&&(!Number.isFinite(k.outgoingU)||k.outgoingU<k.u-1e-8||k.outgoingU>(knots[i+1]?.u??k.u)+1e-8))throw new Error('Alça de saída inválida.');}
  return {density:curve.density,knots,...(curve.basis==='physical'?{basis:'physical' as const}:{})};
}
export function blendBezier(a:BezierCurve|undefined,b:BezierCurve|undefined,t:number):BezierCurve{
  // União das subdivisões por amostragem de valores/derivadas para seções vizinhas.
  if(!a&&!b)return emptyCurve();
  if(t===0&&a)return structuredClone(a);if(t===1&&b)return structuredClone(b);
  // Com a mesma parametrização, a mistura dos controles é exata. Uma curva
  // ausente equivale a deslocamento zero sobre a parametrização da outra.
  const template=a??b!;
  const zero=(curve:BezierCurve):BezierCurve=>({...curve,knots:curve.knots.map(k=>({...k,value:[0,0],incoming:[0,0],outgoing:[0,0],...(k.axial?{axial:{value:0,incoming:0,outgoing:0}}:{})}))});
  const left=a??zero(template),right=b??zero(template);
  const controlU=(curve:BezierCurve,i:number,side:'incoming'|'outgoing')=>{
    const k=curve.knots[i],neighbor=curve.knots[i+(side==='incoming'?-1:1)];
    return k[side==='incoming'?'incomingU':'outgoingU']??k.u+((neighbor?.u??k.u)-k.u)/3;
  };
  const compatible=left.knots.length===right.knots.length&&left.knots.every((k,i)=>
    k.u===right.knots[i].u&&(['incoming','outgoing'] as const).every(side=>controlU(left,i,side)===controlU(right,i,side)));
  if(compatible)return {...(left.basis==='physical'||right.basis==='physical'?{basis:'physical' as const}:{}),density:Math.max(left.density,right.density),knots:left.knots.map((k,i)=>({
    ...structuredClone(k),...((k.axial||right.knots[i].axial)?{axial:{value:(k.axial?.value??0)*(1-t)+(right.knots[i].axial?.value??0)*t,incoming:(k.axial?.incoming??0)*(1-t)+(right.knots[i].axial?.incoming??0)*t,outgoing:(k.axial?.outgoing??0)*(1-t)+(right.knots[i].axial?.outgoing??0)*t}}:{}),value:mix(k.value,right.knots[i].value,t),incoming:mix(k.incoming,right.knots[i].incoming,t),outgoing:mix(k.outgoing,right.knots[i].outgoing,t),
  }))};
  const stations=[...new Set([...(a?.knots??[]).map(k=>k.u),...(b?.knots??[]).map(k=>k.u),0,1])].sort((x,y)=>x-y);
  const value=(u:number)=>mix(evaluateBezier(a,u),evaluateBezier(b,u),t);
  const axialAt=(curve:BezierCurve|undefined,u:number)=>curve?evaluateBezier({...curve,knots:curve.knots.map(k=>({...k,value:[k.axial?.value??0,0],incoming:[k.axial?.incoming??0,0],outgoing:[k.axial?.outgoing??0,0]}))},u)[0]:0;
  const axialValue=(u:number)=>axialAt(a,u)*(1-t)+axialAt(b,u)*t;
  const hasAxial=[...(a?.knots??[]),...(b?.knots??[])].some(k=>k.axial);

  return {...(a?.basis==='physical'||b?.basis==='physical'?{basis:'physical' as const}:{}),density:Math.max(a?.density??0,b?.density??0),knots:stations.map((u,i)=>{
    const v=value(u),epsilon=1e-5,lo=Math.max(0,u-epsilon),hi=Math.min(1,u+epsilon),left=value(lo),right=value(hi),slope:Vec2=[(right[0]-left[0])/(hi-lo),(right[1]-left[1])/(hi-lo)];
    const before=(u-(stations[i-1]??u))/3,after=((stations[i+1]??u)-u)/3;
    return {u,...(hasAxial?{axial:{value:axialValue(u),incoming:axialValue(u)-(axialValue(hi)-axialValue(lo))/(hi-lo)*before,outgoing:axialValue(u)+(axialValue(hi)-axialValue(lo))/(hi-lo)*after}}:{}),value:v,incoming:[v[0]-slope[0]*before,v[1]-slope[1]*before],outgoing:[v[0]+slope[0]*after,v[1]+slope[1]*after]};
  })};
}

export type Vec3=[number,number,number];
export function controlU(curve:BezierCurve,index:number,side:'incoming'|'outgoing'):number{
  const k=curve.knots[index],neighbor=curve.knots[index+(side==='incoming'?-1:1)];
  return k[side==='incoming'?'incomingU':'outgoingU']??k.u+((neighbor?.u??k.u)-k.u)/3;
}
export function baseControl(base:(u:number)=>Vec3,anchor:number,u:number):Vec3{
  const lo=Math.max(0,anchor-1e-5),hi=Math.min(1,anchor+1e-5),a=base(lo),b=base(hi),center=base(anchor);
  return center.map((v,j)=>v+(b[j]-a[j])/(hi-lo)*(u-anchor)) as Vec3;
}
export function physicalControl(curve:BezierCurve,index:number,field:'value'|'incoming'|'outgoing',base:(u:number)=>Vec3,axes:[number,number],gain:Vec2=[1,1]):Vec3{
  const k=curve.knots[index],point=field==='value'?base(k.u):baseControl(base,k.u,controlU(curve,index,field));
  const axial=[0,1,2].find(axis=>!axes.includes(axis))!;
  point[axes[0]]+=k[field][0]*gain[0];point[axes[1]]+=k[field][1]*gain[1];point[axial]+=k.axial?.[field]??0;
  return point;
}
export function evaluatePhysical(curve:BezierCurve,u:number,base:(u:number)=>Vec3,axes:[number,number],gain:Vec2=[1,1]):Vec3{
  if(curve.basis!=='physical'){const point=base(u),v=evaluateBezier(curve,u);point[axes[0]]+=v[0]*gain[0];point[axes[1]]+=v[1]*gain[1];return point;}
  const exact=curve.knots.findIndex(k=>k.u===u);if(exact>=0)return physicalControl(curve,exact,'value',base,axes,gain);
  const index=Math.max(0,Math.min(curve.knots.length-2,curve.knots.findIndex((k,i)=>i<curve.knots.length-1&&u<=curve.knots[i+1].u)));
  const a=curve.knots[index],b=curve.knots[index+1];
  const p0=physicalControl(curve,index,'value',base,axes,gain),p1=physicalControl(curve,index,'outgoing',base,axes,gain),p2=physicalControl(curve,index+1,'incoming',base,axes,gain),p3=physicalControl(curve,index+1,'value',base,axes,gain);
  // A mesma inversão de parâmetro vale para as três coordenadas físicas.
  const pair={density:0,knots:[{...a,value:[0,0] as Vec2,incoming:[0,0] as Vec2,outgoing:[1/3,0] as Vec2},{...b,value:[1,0] as Vec2,incoming:[2/3,0] as Vec2,outgoing:[1,0] as Vec2}]};
  const t=evaluateBezier(pair,u)[0],v=1-t;
  return p0.map((value,j)=>{const result=v*v*v*value+3*v*v*t*p1[j]+3*v*t*t*p2[j]+t*t*t*p3[j];return Math.abs(result)<1e-8?0:result;}) as Vec3;
}
export function resizePhysical(curve:BezierCurve,density:number,base:(u:number)=>Vec3,axes:[number,number],gain:Vec2=[1,1]):BezierCurve{
  if(curve.basis!=='physical')return resizeBezier(curve,density);
  const axial=[0,1,2].find(axis=>!axes.includes(axis))!;
  const absolute=structuredClone(curve),third=structuredClone(curve);
  curve.knots.forEach((k,i)=>{for(const field of ['value','incoming','outgoing'] as const){const point=physicalControl(curve,i,field,base,axes,gain);absolute.knots[i][field]=[point[axes[0]],point[axes[1]]];third.knots[i][field]=[point[axial],0];}});
  const xy=resizeBezier(absolute,density,false),z=resizeBezier(third,density,false);
  xy.knots.forEach((k,i)=>{k.axial={value:0,incoming:0,outgoing:0};for(const field of ['value','incoming','outgoing'] as const){const origin=field==='value'?base(k.u):baseControl(base,k.u,controlU(xy,i,field));k[field]=[(k[field][0]-origin[axes[0]])/gain[0],gain[1]?(k[field][1]-origin[axes[1]])/gain[1]:0];k.axial[field]=z.knots[i][field][0]-origin[axial];}});
  return xy;
}
