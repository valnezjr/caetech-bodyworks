import {deformBodyPoint,sampleSection,wheelSurfacePoint} from './geometry.ts';
import {cachedGeometry} from './geometry-cache.ts';
import type {Project} from './project.ts';

// A normal da chapa vem da superfície autoral deformada, não da triangulação
// irregular criada pelo recorte. O retorno interno tem sua própria família.
export function wheelBodyNormal(p:Project,t:number,segment:number,u:number):[number,number,number]{
  return cachedGeometry(p,`wheel-normal:${t}:${segment}:${u}`,()=>{
    const at=(t:number,u:number)=>deformBodyPoint(p,wheelSurfacePoint(p,sampleSection(p,t),segment,u));
    const a=at(Math.max(0,t-1e-5),u),b=at(Math.min(1,t+1e-5),u);
    const c=at(t,Math.max(0,u-1e-4)),d=at(t,Math.min(1,u+1e-4));
    const x=b.map((v,i)=>v-a[i]);let v=d.map((n,i)=>n-c[i]);
    // Um salto entre representações de perfil não define uma derivada local.
    // Nessa amostra, usar a normal da malha efetivamente renderizada, como antes.
    if(Math.hypot(...x)>Math.max(5,p.length*2e-5*32))return [0,0,0];
    if(u<1e-6&&segment>0||u>1-1e-6&&segment<5){
      const other=segment+(u<.5?-1:1),s=sampleSection(p,t);
      const e=deformBodyPoint(p,wheelSurfacePoint(p,s,other,u<.5?1-1e-4:0));
      const f=deformBodyPoint(p,wheelSurfacePoint(p,s,other,u<.5?1:1e-4));
      const adjacent=f.map((n,i)=>n-e[i]),l=Math.hypot(...v)||1,m=Math.hypot(...adjacent)||1;
      v=v.map((n,i)=>n/l+adjacent[i]/m);
    }
    const n:[number,number,number]=[v[1]*x[2]-v[2]*x[1],v[2]*x[0]-v[0]*x[2],v[0]*x[1]-v[1]*x[0]];
    if(segment===0&&u<1e-6)n[2]=0; // Plano de simetria do teto.
    const length=Math.hypot(...n)||1;return n.map(v=>v/length) as [number,number,number];
  });
}
