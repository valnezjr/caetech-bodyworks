import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMesh, sampleSection, validateMesh, wheelArchIssues } from '../src/core/geometry.ts';
import { createProject, insertSection, parseProject, readProject, serializeProject } from '../src/core/project.ts';
import * as H from '../src/core/history.ts';

test('projeto portátil preserva exatamente parâmetros e IDs',()=>{
  const p=createProject();
  assert.deepEqual(readProject(serializeProject(p)),p);
  assert.throws(()=>readProject('{'));
  assert.throws(()=>parseProject({...p,version:99}));
  assert.throws(()=>parseProject({...p,units:'m'}));
  assert.throws(()=>parseProject({...p,length:Infinity}));
  assert.throws(()=>parseProject({...p,sections:p.sections.map(s=>({...s,id:'duplicado'}))}));
  assert.throws(()=>parseProject({...p,sections:[...p.sections].reverse()}));
  assert.throws(()=>parseProject({...p,sections:p.sections.map((s,i)=>({...s,t:i===2?p.sections[1].t:s.t}))}));
});

test('malha é fechada, orientada, simétrica, determinística e em metros',()=>{
  const p=createProject(),m=buildMesh(p);
  assert.deepEqual(validateMesh(m),[]);
  assert.deepEqual(m,buildMesh(readProject(serializeProject(p))));
  const points:number[][]=[];
  for(let i=0;i<m.positions.length;i+=3) points.push(Array.from(m.positions.slice(i,i+3)));
  assert.ok(Math.abs(Math.min(...points.map(p=>p[0]))+2.2)<1e-6);
  assert.ok(Math.abs(Math.max(...points.map(p=>p[0]))-2.2)<1e-6);
  for (const [x,y,z] of points) assert.ok(points.some(p=>Math.abs(p[0]-x)<1e-6&&Math.abs(p[1]-y)<1e-6&&Math.abs(p[2]+z)<1e-6));
  const edges=new Map<string,number>();
  let volume=0;
  for(let i=0;i<m.indices.length;i+=3) {
    const ids=Array.from(m.indices.slice(i,i+3));
    const [a,b,c]=ids.map(id=>points[id]);
    volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
    for(let e=0;e<3;e++) { const a=ids[e],b=ids[(e+1)%3],k=a<b?`${a}:${b}`:`${b}:${a}`;edges.set(k,(edges.get(k)??0)+(a<b?1:-1)); }
  }
  assert.ok(volume>1,'volume assinado positivo garante orientação externa global');
  assert.ok([...edges.values()].every(value=>value===0),'faces vizinhas percorrem a aresta em sentidos opostos');
  assert.equal(m.uv.length,points.length*2);
  assert.ok([...m.uv].every(v=>v>=0&&v<=1));
});

test('alterações de proporção e de seções mantêm índices e fechamento',()=>{
  for(const length of [2500,4400,6500]) {
    for(const width of [300,1800,2600]) {
      const p=createProject(); p.length=length;p.wheelbase=Math.min(p.wheelbase,length-600);
      p.sections=p.sections.map((s,i)=>({...s,width:i%2?width:Math.min(width+100,2600)}));
      assert.deepEqual(validateMesh(buildMesh(p)),[]);
    }
  }
  const p=createProject();
  const added=insertSection(p,p.sections[2].id,'novo-id');
  assert.equal(added.sections.length,p.sections.length+1);
  assert.deepEqual(added.sections.filter(s=>s.id!=='novo-id'),p.sections);
  assert.deepEqual(validateMesh(buildMesh(added)),[]);
  assert.throws(()=>insertSection(p,p.sections.at(-1)!.id,'novo-id'));
  assert.throws(()=>buildMesh(p,100));
});

test('arraste é uma operação reversível e nova edição descarta o refazer',()=>{
  const p=createProject();let h=H.history(p);
  h=H.begin(h);
  for(let length=4410;length<=4500;length+=10) h=H.change(h,{...h.present,length});
  h=H.commit(h);
  assert.equal(h.past.length,1);
  h=H.undo(h);assert.deepEqual(h.present,p);
  h=H.redo(h);assert.equal(h.present.length,4500);
  h=H.undo(h);h=H.change(h,{...h.present,length:4700});
  assert.equal(h.future.length,0);
  assert.equal(H.redo(h).present.length,4700);
  h=H.begin(h);h=H.commit(h);assert.equal(h.past.length,1);
});

test('projetos V1 migram sem adicionar recortes à forma anterior',()=>{
  const p=createProject(),{wheelArches,...old}=p;
  const migrated=parseProject({...old,version:1});
  assert.equal(migrated.version,2);assert.equal(migrated.wheelArches.enabled,false);
  assert.deepEqual(migrated.sections,p.sections);
  assert.deepEqual(buildMesh(migrated),buildMesh({...p,wheelArches:{...wheelArches,enabled:false}}));
  assert.throws(()=>parseProject({...p,wheelArches:{...wheelArches,enabled:'sim'}}));
  assert.throws(()=>parseProject({...p,wheelArches:{...wheelArches,depth:NaN}}));
});

// Interseção com raio lateral: a caixa tem que recuar a superfície, não só
// sobrepor uma forma de arco sobre a carroceria intacta.
function outerZ(mesh:ReturnType<typeof buildMesh>,x:number,y:number): number {
  const hits:number[]=[];
  for(let i=0;i<mesh.indices.length;i+=3) {
    const [a,b,c]=Array.from(mesh.indices.slice(i,i+3)).map(id=>Array.from(mesh.positions.slice(id*3,id*3+3)));
    const denominator=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
    if(Math.abs(denominator)<1e-12) continue;
    const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/denominator;
    const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/denominator;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6) hits.push(u*a[2]+v*b[2]+(1-u-v)*c[2]);
  }
  return Math.max(...hits);
}

test('quatro caixas recuam a superfície e acompanham os eixos',()=>{
  const p=createProject(),m=buildMesh(p),solid=buildMesh({...p,wheelArches:{...p.wheelArches,enabled:false}});
  assert.deepEqual(wheelArchIssues(p),[]);
  assert.equal(m.regions?.length,m.indices.length/3);
  assert.ok(m.regions?.includes(1));
  for(const wheelbase of [2200,2700,3100]) {
    const changed={...p,wheelbase},arched=buildMesh(changed),plain=buildMesh({...changed,wheelArches:{...p.wheelArches,enabled:false}});
    assert.deepEqual(validateMesh(arched),[]);
    for(const x of [-wheelbase/2000,wheelbase/2000]) {
      assert.ok(outerZ(plain,x,.5)-outerZ(arched,x,.5)>.20,'a parede interna fica ao menos 200 mm atrás da lateral');
      assert.ok(Math.abs(outerZ(plain,x,.8)-outerZ(arched,x,.8))<.003,'a superfície acima do arco é preservada');
    }
  }
  assert.ok(outerZ(solid,-1.35,.5)-outerZ(m,-1.35,.5)>.20);
  assert.equal(sampleSection(p,0).width,p.sections[0].width);
  assert.equal(sampleSection(p,1).width,p.sections.at(-1)!.width);
});

test('arcos regeneram nos limites de raio e profundidade sem abrir a malha',()=>{
  for(const radius of [340,380,500]) for(const depth of [100,240,400]) for(const subdivisions of [1,6,12]) {
    const p=createProject();p.wheelArches={enabled:true,radius,depth};
    // O teto pode ser baixo demais para o maior arco na base do para-brisa.
    p.sections=p.sections.map(s=>({...s,roof:Math.max(s.roof,1000)}));
    assert.deepEqual(wheelArchIssues(p),[]);
    assert.deepEqual(validateMesh(buildMesh(p,subdivisions)),[],`raio ${radius}, profundidade ${depth}, resolução ${subdivisions}`);
  }
  const p=createProject();p.length=3000;p.wheelbase=2400;
  assert.match(wheelArchIssues(p).join(' '),/balanços/);
  const narrow=createProject();narrow.sections=narrow.sections.map(s=>({...s,width:500}));
  assert.match(wheelArchIssues(narrow).join(' '),/central/);
});
