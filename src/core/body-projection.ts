import type {MeshData} from './geometry.ts';
type Point=[number,number,number];
export interface BodyProjector {(x:number,y:number):Point;contains:(x:number,y:number)=>boolean}
// Projeção lateral sobre os triângulos que de fato serão renderizados/exportados.
// Retorna a superfície externa positiva; o outro lado usa a mesma simetria do body.
export function createBodyProjector(mesh:MeshData):BodyProjector{
  const triangles:{a:Point;b:Point;c:Point;den:number}[]=[],grid=new Map<string,number[]>(),cache=new Map<string,Point>(),cell=150;
  for(let i=0;i<mesh.indices.length;i+=3){
    if(mesh.regions?.[i/3]===1)continue; // A parede da caixa não é a chapa de assentamento.
    const [a,b,c]=Array.from(mesh.indices.subarray(i,i+3),id=>Array.from(mesh.positions.subarray(id*3,id*3+3),v=>v*1000) as Point);
    const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
    if(Math.abs(den)<1e-8||Math.max(a[2],b[2],c[2])<=0)continue;
    const id=triangles.length;triangles.push({a,b,c,den});
    for(let x=Math.floor(Math.min(a[0],b[0],c[0])/cell);x<=Math.floor(Math.max(a[0],b[0],c[0])/cell);x++)
      for(let y=Math.floor(Math.min(a[1],b[1],c[1])/cell);y<=Math.floor(Math.max(a[1],b[1],c[1])/cell);y++){
        const key=`${x}:${y}`,list=grid.get(key)??[];list.push(id);grid.set(key,list);
      }
  }
  if(!triangles.length)throw new Error('Não há superfície lateral para assentar o alargador.');
  const contains=(x:number,y:number)=>{
    for(const id of grid.get(`${Math.floor(x/cell)}:${Math.floor(y/cell)}`)??[]){
      const {a,b,c,den}=triangles[id],u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,
        v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;
      if(u>=-1e-7&&v>=-1e-7&&1-u-v>=-1e-7)return true;
    }
    return false;
  };
  const project=(x:number,y:number):Point=>{
    const key=`${x.toFixed(5)}:${y.toFixed(5)}`,known=cache.get(key);if(known)return [...known];
    let z=-Infinity;
    for(const id of grid.get(`${Math.floor(x/cell)}:${Math.floor(y/cell)}`)??[]){
      const {a,b,c,den}=triangles[id],u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,
        v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den,w=1-u-v;
      if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)z=Math.max(z,a[2]*u+b[2]*v+c[2]*w);
    }
    let result:Point=[x,y,z];
    if(!Number.isFinite(z)){
      // Fora da projeção, assentar na borda real mais próxima em vez de flutuar.
      let best=Infinity;
      for(const {a,b,c} of triangles)for(const [p,q] of [[a,b],[b,c],[c,a]]){
        const dx=q[0]-p[0],dy=q[1]-p[1],length=dx*dx+dy*dy;if(length<1e-12)continue;
        const t=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/length)),px=p[0]+t*dx,py=p[1]+t*dy,pz=p[2]+t*(q[2]-p[2]),distance=(x-px)**2+(y-py)**2;
        if(distance<best-1e-8||Math.abs(distance-best)<1e-8&&pz>result[2]){best=distance;result=[px,py,pz];}
      }
    }
    cache.set(key,result);return [...result];
  };
  return Object.assign(project,{contains});
}
