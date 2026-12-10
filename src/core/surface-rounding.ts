import type {Vec2} from './bezier.ts';
// Raio em mm no plano tangente local; os pontos continuam sobre a chapa autoral.
export function roundSurfacePolygon(points:Vec2[],radii:number[],sample:(q:Vec2)=>number[]){
 const effectiveRadii:number[]=[],polygon:Vec2[]=[];
 points.forEach((c,i)=>{
  const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length],o=sample(c),du=sample([c[0]+1e-5,c[1]]).map((v,j)=>(v-o[j])/1e-5),dv=sample([c[0],c[1]+1e-5]).map((v,j)=>(v-o[j])/1e-5);
  const x=Math.hypot(...du),y=dv.reduce((s,v,j)=>s+v*du[j],0)/x,z=Math.sqrt(Math.max(0,dv.reduce((s,v)=>s+v*v,0)-y*y));
  if(x<1e-6||z<1e-6)throw new Error('Superfície estreita demais para arredondar o canto.');
  const metric=(q:Vec2):Vec2=>[(q[0]-c[0])*x+(q[1]-c[1])*y,(q[1]-c[1])*z],a=metric(prev),b=metric(next),la=Math.hypot(...a),lb=Math.hypot(...b),A=a.map(v=>v/la),B=b.map(v=>v/lb),angle=Math.acos(Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]))),tangent=Math.tan(angle/2);
  if(!radii[i]||angle<.02||Math.PI-angle<.005){effectiveRadii.push(0);polygon.push(c);return;}
  const t=Math.min(radii[i]/tangent,la*.45,lb*.45),r=t*tangent,bisector=[A[0]+B[0],A[1]+B[1]],len=Math.hypot(...bisector),center=bisector.map(v=>v/len*r/Math.sin(angle/2)),v=[A[0]*t-center[0],A[1]*t-center[1]],w=[B[0]*t-center[0],B[1]*t-center[1]],sweep=Math.atan2(v[0]*w[1]-v[1]*w[0],v[0]*w[0]+v[1]*w[1]),start=Math.atan2(v[1],v[0]),steps=Math.max(3,Math.min(32,Math.ceil(Math.abs(sweep)/Math.min(Math.PI/12,Math.sqrt(8*.15/r)))));
  // Fillets abaixo da tolerância de forma só criariam lascas numéricas.
  if(r*(1/Math.sin(angle/2)-1)<.05){effectiveRadii.push(0);polygon.push(c);return;}
  effectiveRadii.push(r);
  for(let j=0;j<=steps;j++){const theta=start+sweep*j/steps,px=center[0]+r*Math.cos(theta),py=center[1]+r*Math.sin(theta),dv=py/z;polygon.push([c[0]+(px-y*dv)/x,c[1]+dv]);}
 });
 return {polygon,effectiveRadii};
}
