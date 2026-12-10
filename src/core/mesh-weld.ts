import type {MeshData} from './geometry.ts';
export function weldStoredVertices(mesh:MeshData,tolerance=0):MeshData{
  const ids=new Map<string,number>(),mapping:number[]=[],positions:number[]=[],normals:number[]=[],uv:number[]=[],cells=new Map<number,number[]>();
  const hash=(x:number,y:number,z:number)=>Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791),squared=tolerance*tolerance;
  for(let i=0;i<mesh.positions.length/3;i++){
    const px=mesh.positions[i*3],py=mesh.positions[i*3+1],pz=mesh.positions[i*3+2],key=`${px}:${py}:${pz}`;let id=ids.get(key);
    const cx=tolerance?Math.floor(px/tolerance):0,cy=tolerance?Math.floor(py/tolerance):0,cz=tolerance?Math.floor(pz/tolerance):0;
    if(id===undefined&&tolerance)for(let x=-1;x<=1&&id===undefined;x++)for(let y=-1;y<=1&&id===undefined;y++)for(let z=-1;z<=1&&id===undefined;z++){
      // Colisões do hash são filtradas pela distância real; não alteram a soldagem.
      for(const candidate of cells.get(hash(cx+x,cy+y,cz+z))??[]){
        const dx=px-positions[candidate*3],dy=py-positions[candidate*3+1],dz=pz-positions[candidate*3+2];
        if(dx*dx+dy*dy+dz*dz<=squared){id=candidate;break;}
      }
    }
    if(id===undefined){
      id=positions.length/3;positions.push(px,py,pz);uv.push(mesh.uv[i*2],mesh.uv[i*2+1]);
      if(mesh.bodyNormals)normals.push(mesh.bodyNormals[i*3],mesh.bodyNormals[i*3+1],mesh.bodyNormals[i*3+2]);
      if(tolerance){const cellKey=hash(cx,cy,cz),bucket=cells.get(cellKey);if(bucket)bucket.push(id);else cells.set(cellKey,[id]);}
    }
    ids.set(key,id);mapping.push(id);
  }
  if(positions.length===mesh.positions.length)return mesh;
  const indices:number[]=[],regions:number[]=[],seen=new Set<string>();
  for(let i=0;i<mesh.indices.length;i+=3){
    const a=mapping[mesh.indices[i]],b=mapping[mesh.indices[i+1]],c=mapping[mesh.indices[i+2]];
    if(a===b||b===c||a===c)continue;
    const key=[a,b,c].sort((a,b)=>a-b).join(':');if(seen.has(key))continue;
    seen.add(key);indices.push(a,b,c);regions.push(mesh.regions?.[i/3]??0);
  }
  return {...mesh,...(mesh.bodyNormals?{bodyNormals:new Float32Array(normals)}:{}),positions:new Float32Array(positions),uv:new Float32Array(uv),indices:new Uint32Array(indices),...(mesh.regions?{regions:new Uint8Array(regions)}:{})};
}
