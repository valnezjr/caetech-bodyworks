import { parseProject } from './project.ts';
import type { Project, Section } from './project.ts';
import { buildArchedMesh, wheelArchIssues as checkArches } from './wheel-arches.ts';

export interface MeshData { positions: Float32Array; indices: Uint32Array; uv: Float32Array; ringSize: number; rings: number; regions?: Uint8Array }
type Point = [number, number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Hermite monotônica por parâmetro: não cria alturas/larguras fora dos controles.
function interpolate(sections: Section[], index: number, t: number, key: 'width' | 'roof' | 'shoulder' | 'roofRatio'): number {
  const a = sections[index], b = sections[index + 1], span = b.t - a.t;
  const slope = (i: number) => (sections[i + 1][key] - sections[i][key]) / (sections[i + 1].t - sections[i].t);
  const tangent = (i: number) => {
    if (i === 0) return slope(0);
    if (i === sections.length - 1) return slope(i - 1);
    const left = slope(i - 1), right = slope(i);
    return left * right <= 0 ? 0 : 2 * left * right / (left + right);
  };
  return (2*t**3-3*t*t+1)*a[key] + (t**3-2*t*t+t)*span*tangent(index)
    + (-2*t**3+3*t*t)*b[key] + (t**3-t*t)*span*tangent(index+1);
}

export function sectionPoints(p: Project, s: Section): Point[] {
  const w = s.width / 2, f = p.floor, x = (s.t - .5) * p.length;
  const half: Point[] = [
    [x, s.roof, 0], [x, s.roof - 25, w*s.roofRatio],
    [x, s.shoulder, w*.94], [x, lerp(f, s.shoulder, .72), w],
    [x, f+55, w*.94], [x, f, w*.65], [x, f, 0],
  ];
  return [...half, ...half.slice(1, -1).reverse().map(([x,y,z]): Point => [x,y,-z])];
}

export function sampleSection(p:Project,t:number): Section {
  const index=Math.min(p.sections.length-2,Math.max(0,p.sections.findIndex((s,i)=>i<p.sections.length-1&&t>=s.t&&t<=p.sections[i+1].t)));
  const a=p.sections[index],b=p.sections[index+1],u=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)));
  const s:Section={...a,t,width:interpolate(p.sections,index,u,'width'),roof:interpolate(p.sections,index,u,'roof'),
    shoulder:interpolate(p.sections,index,u,'shoulder'),roofRatio:interpolate(p.sections,index,u,'roofRatio')};
  s.shoulder=Math.max(p.floor+60,Math.min(s.roof-40,s.shoulder));
  return s;
}

export function wheelArchIssues(p:Project): string[] { return checkArches(p,t=>sampleSection(p,t)); }

export function buildMesh(project: Project, subdivisions = 6): MeshData {
  const p = parseProject(project);
  if (!Number.isInteger(subdivisions) || subdivisions < 1 || subdivisions > 32) throw new Error('Resolução inválida.');
  if(p.wheelArches.enabled&&!wheelArchIssues(p).length) return buildArchedMesh(p,subdivisions,t=>sampleSection(p,t));
  const ringSize = 36, rings = (p.sections.length - 1)*subdivisions + 1;
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let r = 0; r < rings; r++) {
    const index = Math.min(Math.floor(r/subdivisions), p.sections.length-2);
    const t = (r-index*subdivisions)/subdivisions;
    const a = p.sections[index], b = p.sections[index+1];
    const s: Section = { ...a, t: lerp(a.t,b.t,t),
      width: interpolate(p.sections,index,t,'width'), roof: interpolate(p.sections,index,t,'roof'),
      shoulder: interpolate(p.sections,index,t,'shoulder'), roofRatio: interpolate(p.sections,index,t,'roofRatio') };
    s.shoulder = Math.max(p.floor+60,Math.min(s.roof-40,s.shoulder));
    const corners = sectionPoints(p,s);
    for (let k = 0; k < ringSize; k++) {
      const i = Math.floor(k/3), u = (k%3)/3, a = corners[i], b = corners[(i+1)%12];
      positions.push(lerp(a[0],b[0],u)/1000, lerp(a[1],b[1],u)/1000, lerp(a[2],b[2],u)/1000);
      uv.push(s.t,k/ringSize);
      if (r < rings-1) {
        const v = r*ringSize+k, next = r*ringSize+(k+1)%ringSize;
        indices.push(v,next,v+ringSize, next,next+ringSize,v+ringSize);
      }
    }
  }
  for (const end of [0, rings-1]) {
    const s = end === 0 ? p.sections[0] : p.sections.at(-1)!;
    const center = positions.length/3;
    positions.push((s.t-.5)*p.length/1000,(s.roof+p.floor)/2000,0);
    uv.push(s.t,.5);
    for (let k = 0; k < ringSize; k++) {
      const a = end*ringSize+k, b = end*ringSize+(k+1)%ringSize;
      indices.push(...(end === 0 ? [center,b,a] : [center,a,b]));
    }
  }
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices), uv: new Float32Array(uv), ringSize, rings };
}

export function validateMesh(m: MeshData): string[] {
  const errors: string[] = [], edges = new Map<string, number>();
  if ([...m.positions, ...m.uv].some(v => !Number.isFinite(v))) errors.push('Coordenadas não finitas.');
  if (m.uv.length !== m.positions.length/3*2) errors.push('Quantidade de UVs inválida.');
  if (m.regions && m.regions.length !== m.indices.length/3) errors.push('Quantidade de regiões inválida.');
  if (m.regions && m.regions.some(region=>region>1)) errors.push('Região de material desconhecida.');
  for (let i=0; i<m.indices.length; i+=3) {
    const ids = [m.indices[i],m.indices[i+1],m.indices[i+2]];
    if (ids.some(v => v >= m.positions.length/3)) { errors.push('Índice fora da malha.'); break; }
    const [a,b,c] = ids.map(v => Array.from(m.positions.slice(v*3,v*3+3)));
    const ab = b.map((v,j)=>v-a[j]), ac = c.map((v,j)=>v-a[j]);
    const area = Math.hypot(ab[1]*ac[2]-ab[2]*ac[1], ab[2]*ac[0]-ab[0]*ac[2], ab[0]*ac[1]-ab[1]*ac[0]);
    if (area < 1e-10) { errors.push('Face degenerada.'); break; }
    for (let e=0;e<3;e++) {
      const a=ids[e],b=ids[(e+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`;
      edges.set(key,(edges.get(key)??0)+1);
    }
  }
  if ([...edges.values()].some(count=>count!==2)) errors.push('Malha com borda aberta ou aresta não manifold.');
  return errors;
}
