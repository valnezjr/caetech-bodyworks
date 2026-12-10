import type {MeshData} from './geometry.ts';
import type {Project} from './project.ts';
import {wheelDesignOffset} from './wheel-design.ts';

// Subdivide apenas arestas onde a deformação curva se afasta da corda.
// A decisão é compartilhada por ambas as faces, evitando junções T.
export function refineWheelMesh(mesh:MeshData,p:Project,deformation?:(point:[number,number,number])=>number):MeshData{
  if(!deformation&&(!p.wheelArches.enabled||!Object.values(p.wheelArches.axles??{}).some(d=>d?.enabled&&d.fender.construction!=='separate'&&(d.fender.enabled&&d.fender.projection>0||d.lip.projection>0))))return mesh;
  const samples=[.25,.5,.75];
  const displacement=deformation??((point:[number,number,number])=>wheelDesignOffset(p,point));
  const positions=Array.from(mesh.positions),uv=Array.from(mesh.uv),indices:number[]=[],regions:number[]=[];
  const normals=mesh.bodyNormals?Array.from(mesh.bodyNormals):undefined;
  const point=(id:number):[number,number,number]=>[positions[id*3]*1000,positions[id*3+1]*1000,positions[id*3+2]*1000];
  const offsets=new Map<number,number>(),midpoints=new Map<number,number>();
  const count=mesh.positions.length/3,edgeKey=(a:number,b:number)=>a<b?a*count+b:b*count+a;
  const protectedEdges=new Set<number>();
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.subarray(i,i+3),pa=point(a),pb=point(b),pc=point(c);
    const ab=pb.map((v,j)=>(v-pa[j])/1000),ac=pc.map((v,j)=>(v-pa[j])/1000);
    const area=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);
    if(area<1e-8)for(const [x,y] of [[a,b],[b,c],[c,a]])protectedEdges.add(edgeKey(x,y));
  }
  const offset=(id:number)=>{let v=offsets.get(id);if(v===undefined){v=displacement(point(id));offsets.set(id,v);}return v;};
  function midpoint(a:number,b:number){
    const key=edgeKey(a,b),known=midpoints.get(key);if(known!==undefined)return known;
    if(protectedEdges.has(key)){midpoints.set(key,-1);return -1;}
    const pa=point(a),pb=point(b),m=pa.map((v,j)=>(v+pb[j])/2) as [number,number,number];
    let id=-1;
    if(Math.hypot(...pa.map((v,j)=>v-pb[j]))>12&&samples.some(u=>Math.abs(displacement(pa.map((v,j)=>v+(pb[j]-v)*u) as [number,number,number])-(offset(a)*(1-u)+offset(b)*u))>.35)){
      const va=uv[a*2+1],vb=uv[b*2+1],v=Math.abs(va-vb)>.5?((va+vb+1)/2)%1:(va+vb)/2;
      id=positions.length/3;positions.push(...m.map(v=>v/1000));uv.push((uv[a*2]+uv[b*2])/2,v);
      if(normals)for(let axis=0;axis<3;axis++)normals.push((normals[a*3+axis]+normals[b*3+axis])/2);
    }
    midpoints.set(key,id);return id;
  }
  const splitFaces=(a:number,b:number,c:number)=>{
    const ab=midpoints.get(edgeKey(a,b))??-1;
    const bc=midpoints.get(edgeKey(b,c))??-1;
    const ca=midpoints.get(edgeKey(c,a))??-1;
    const mask=(ab>=0?1:0)|(bc>=0?2:0)|(ca>=0?4:0);
    if(mask===1)return [[a,ab,c],[ab,b,c]];
    if(mask===2)return [[b,bc,a],[bc,c,a]];
    if(mask===4)return [[c,ca,b],[ca,a,b]];
    if(mask===3)return [[a,ab,c],[ab,bc,c],[ab,b,bc]];
    if(mask===6)return [[b,bc,a],[bc,ca,a],[bc,c,ca]];
    if(mask===5)return [[c,ca,b],[ca,ab,b],[ca,a,ab]];
    if(mask===7)return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]];
    return [[a,b,c]];
  };
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.subarray(i,i+3);midpoint(a,b);midpoint(b,c);midpoint(c,a);
  }
  // Cancelar apenas as divisões locais instáveis. A decisão pertence à aresta:
  // a face vizinha usa a mesma divisão e nunca recebe uma junção T.
  const projected=new Map<number,number[]>();
  const after=(id:number)=>{
    let q=projected.get(id);if(q)return q;
    const v=point(id);q=[v[0]/1000,v[1]/1000,(v[2]+(deformation?1:Math.sign(v[2]))*offset(id))/1000].map(Math.fround);
    projected.set(id,q);return q;
  };
  const stable=(face:number[])=>{
    const a=after(face[0]),b=after(face[1]),c=after(face[2]);
    const ab=b.map((v,j)=>v-a[j]),ac=c.map((v,j)=>v-a[j]);
    return Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])>=1e-9;
  };
  let changed=true;
  while(changed){
    changed=false;
    for(let i=0;i<mesh.indices.length;i+=3){
      const [a,b,c]=mesh.indices.subarray(i,i+3),faces=splitFaces(a,b,c);
      if(faces.length===1||faces.every(stable))continue;
      for(const [x,y] of [[a,b],[b,c],[c,a]]){
        const key=edgeKey(x,y);
        if((midpoints.get(key)??-1)>=0){midpoints.set(key,-1);changed=true;}
      }
    }
  }
  if(![...midpoints.values()].some(id=>id>=0))return mesh;
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.subarray(i,i+3),region=mesh.regions?.[i/3]??0;
    for(const face of splitFaces(a,b,c)){indices.push(...face);regions.push(region);}
  }
  return {...mesh,...(normals?{bodyNormals:new Float32Array(normals)}:{}),positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),...(mesh.regions?{regions:new Uint8Array(regions)}:{})};
}
