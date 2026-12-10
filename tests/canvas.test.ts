import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as History from '../src/core/history.ts';
import assert from 'node:assert/strict';
import {canvasPaths,moveCanvasPoints,moveCanvasHandle,densityProject,canvasHandlePoint,guidePoint,editCanvasPoints,editCanvasHandle} from '../src/core/canvas-edit.ts';
import type {CanvasTool} from '../src/core/canvas-edit.ts';
import {createProject,createHatchbackProject,parseProject,readProject,serializeProject} from '../src/core/project.ts';
import {shapePenalty} from '../src/core/edit-constraints.ts';
import {endArcPoint} from '../src/core/end-caps.ts';
import {canvasPlanes,projectToCanvasPlane} from '../src/core/canvas-planes.ts';
import {evaluateBezier,resizeBezier} from '../src/core/bezier.ts';
import {buildMesh,validateMesh,sectionProfile,sampleSection} from '../src/core/geometry.ts';
const base=():CanvasTool=>({layer:'micro',kind:'design',volume:'cabin',parameter:'roof',line:'shoulder',section:'section-4',character:''});
test('dois planos projetam a mesma tangente 3D e preservam a componente fora do plano',()=>{
  let p=createProject();const tool=base(),hit={path:0,knot:2};
  assert.deepEqual(canvasPlanes(canvasPaths(p,tool)[0]),['XY','XZ']);
  for(const [plane,delta,fixed] of [['XY',[120,40,0],2],['XZ',[50,0,100],1]] as const){
    const path=canvasPaths(p,tool)[0],anchor=path.point(path.curve.knots[2].u),before=canvasHandlePoint(p,path,2,'outgoing');
    const projected=projectToCanvasPlane(before,anchor,plane);assert.equal(projected[fixed],anchor[fixed]);
    const result=editCanvasHandle(p,tool,hit,'outgoing',[...delta],true);
    assert.equal(result.limited,false);
    const after=canvasHandlePoint(result.project,canvasPaths(result.project,tool)[0],2,'outgoing');
    for(let i=0;i<3;i++)assert.ok(Math.abs(after[i]-before[i]-delta[i])<1e-6);
    assert.deepEqual(validateMesh(buildMesh(result.project)),[]);p=result.project;
  }
  assert.deepEqual(buildMesh(readProject(serializeProject(p))),buildMesh(p));
});
test('alcance ampliado permite alça maior que o antigo limite sem perder o alvo longitudinal',()=>{
  const p=createProject(),tool=base(),path=canvasPaths(p,tool)[0],anchor=path.point(.4),before=canvasHandlePoint(p,path,2,'outgoing');
  const result=editCanvasHandle(p,tool,{path:0,knot:2},'outgoing',[520,0,0],true);
  const after=canvasHandlePoint(result.project,canvasPaths(result.project,tool)[0],2,'outgoing');
  assert.equal(result.limited,false);assert.ok(Math.abs(after[0]-before[0]-520)<1e-6);
  const neighbor=path.point(path.curve.knots[3].u),oldLimit=Math.hypot(...neighbor.map((v,i)=>v-anchor[i]))*.85+20;
  assert.ok(Math.hypot(...after.map((v,i)=>v-anchor[i]))>oldLimit);
  assert.deepEqual(validateMesh(buildMesh(result.project)),[]);
});
test('pontos do perfil aceitam deslocamento longitudinal no plano secundário',()=>{
  const p=createProject(),tool={...base(),kind:'profile'} as CanvasTool,path=canvasPaths(p,tool)[1],u=path.curve.knots[1].u,before=path.point(u);
  assert.deepEqual(canvasPlanes(path),['YZ','XY']);
  const next=moveCanvasPoints(p,tool,[{path:1,knot:1}],[40,0,0]),after=canvasPaths(next,tool)[1].point(u);
  assert.ok(Math.abs(after[0]-before[0]-40)<1e-6);
  assert.ok(Math.abs(after[1]-before[1])<1e-6&&Math.abs(after[2]-before[2])<1e-6);
  assert.deepEqual(validateMesh(buildMesh(next)),[]);
});
test('junções laterais com frente e traseira movem em X e permanecem unidas aos arcos',()=>{
  for(const enabled of [false,true])for(const line of ['roof-edge','shoulder','widest','rocker','underbody'] as const)for(const rear of [false,true])for(const dx of [-90,90]){
    const p=createProject();p.wheelArches.enabled=enabled;
    const tool={...base(),line},paths=canvasPaths(p,tool),knot=rear?paths[0].curve.knots.length-1:0,u=rear?1:0;
    const before=paths[0].point(u),next=moveCanvasPoints(p,tool,[{path:0,knot}],[dx,0,0]),after=canvasPaths(next,tool);
    assert.ok(Math.abs(after[0].point(u)[0]-before[0]-dx)<1e-6,`${line}/${rear}: movimento longitudinal`);
    assert.deepEqual(after[0].point(u),after[rear?1:3].point(0));
    assert.deepEqual(after[2].point(u),after[rear?1:3].point(1));
    assert.deepEqual(validateMesh(buildMesh(next)),[],`${line}/${rear}: fechamento`);
    const restored=readProject(serializeProject(next));assert.deepEqual(buildMesh(restored),buildMesh(next));
  }
});
test('editar pontos da silhueta define o perfil final e desloca a borda da cabine',()=>{
  const p=createProject(),tool:CanvasTool={...base(),layer:'macro',line:'roof-center'},before=canvasPaths(p,tool)[0],u=before.curve.knots[2].u;
  const next=moveCanvasPoints(p,tool,[{path:0,knot:2}],[0,-180,0]);
  assert.equal(next.designBezier?.['roof-center']?.basis,'physical');
  assert.ok(Math.abs(guidePoint(next,u,0)[1]-guidePoint(p,u,0)[1]+180)<1e-6);
  assert.ok(Math.abs(guidePoint(next,u,1)[1]-guidePoint(p,u,1)[1]+180)<1e-6);
  assert.deepEqual(validateMesh(buildMesh(next)),[]);
});
test('alças da silhueta comandam o perfil superior inteiro conforme a influência transversal',()=>{
  const tool:CanvasTool={...base(),layer:'macro',line:'roof-center'};
  for(const gain of [0,.5,1]){
    const p=createProject();p.sections=p.sections.map(s=>({...s,profileControls:s.profileControls.map(c=>c.id==='roof-center'?{...c,roofInfluence:gain}:c)}));
    const edited=moveCanvasHandle(p,tool,{path:0,knot:2},'outgoing',[70,90,0],true);
    assert.equal(edited.designBezier?.['roof-center']?.basis,'physical');
    let max=0;
    for(let i=1;i<40;i++){
      const t=i/40,center=guidePoint(edited,t,0)[1]-guidePoint(p,t,0)[1],edge=guidePoint(edited,t,1)[1]-guidePoint(p,t,1)[1];
      max=Math.max(max,Math.abs(center));assert.ok(Math.abs(edge-center*gain)<1e-6,`influência ${gain}, t=${t}`);
    }
    assert.ok(max>5,'a alça precisa alterar efetivamente o perfil');
    assert.deepEqual(validateMesh(buildMesh(edited)),[]);
    assert.deepEqual(buildMesh(readProject(serializeProject(edited))),buildMesh(edited));
  }
});
test('ponto no canvas segue a superfície e o delta do gizmo nas três camadas',()=>{
  for(const tool of [base(),{...base(),layer:'macro',kind:'envelope'},{...base(),layer:'meso',kind:'transition'}] as CanvasTool[]){
    const p=createProject(),path=canvasPaths(p,tool)[0],index=1,u=path.curve.knots[index].u,position=path.point(u);
    const next=parseProject(moveCanvasPoints(p,tool,[{path:0,knot:index}],[0,35,0])),updated=canvasPaths(next,tool)[0].point(u);
    assert.ok(Math.abs(updated[1]-position[1]-35)<1e-7,`${tool.layer}: delta incorreto`);
  }
});
test('seleção conjunta preserva distância entre pontos e limites da linha',()=>{
  const p=createProject(),tool=base(),path=canvasPaths(p,tool)[0];
  const a=path.point(path.curve.knots[1].u),b=path.point(path.curve.knots[2].u);
  const next=parseProject(moveCanvasPoints(p,tool,[{path:0,knot:1},{path:0,knot:2}],[150,30,0])),q=canvasPaths(next,tool)[0];
  const c=q.point(q.curve.knots[1].u),d=q.point(q.curve.knots[2].u);
  assert.ok(Math.abs(c[1]-a[1]-30)<1e-7);assert.ok(Math.abs(d[1]-b[1]-30)<1e-7);
  assert.ok(Math.abs((d[0]-c[0])-(b[0]-a[0]))<1e-6);
  const limited=moveCanvasPoints(p,tool,path.curve.knots.map((_,knot)=>({path:0,knot})),[-100000,0,0]);assert.doesNotThrow(()=>parseProject(limited));
});
test('alça longitudinal livre, retração e densidade persistem sem alterar a curva',()=>{
  const p=createProject(),tool=base();
  const next=parseProject(moveCanvasHandle(p,tool,{path:0,knot:2},'outgoing',[110,70,0],true));
  const path=canvasPaths(next,tool)[0],before=canvasPaths(p,tool)[0];
  assert.deepEqual(path.curve.knots[2].incoming,before.curve.knots[2].incoming);
  assert.ok(path.curve.knots[2].outgoingU!>path.curve.knots[2].u);
  const refined=resizeBezier(path.curve,2);
  for(let i=0;i<100;i++){const a=evaluateBezier(path.curve,i/100),b=evaluateBezier(refined,i/100);assert.ok(Math.abs(a[0]-b[0])<1e-7);}
  const restored=readProject(serializeProject(next));assert.deepEqual(restored.designBezier,next.designBezier);
  const retracted=parseProject(moveCanvasHandle(next,tool,{path:0,knot:2},'outgoing',[0,0,0],true,true));
  const at=canvasPaths(retracted,tool)[0],anchor=at.point(at.curve.knots[2].u),handle=canvasHandlePoint(retracted,at,2,'outgoing');assert.ok(Math.hypot(...anchor.map((v,i)=>v-handle[i]))<1e-6);
});
test('perfil transversal compartilha fronteiras e preserva simetria',()=>{
  const p=createProject(),tool={...base(),kind:'profile'} as CanvasTool;
  const next=parseProject(moveCanvasPoints(p,tool,[{path:1,knot:1}],[0,30,25]));
  const paths=canvasPaths(next,tool),a=paths[1].point(1),b=paths[2].point(0);assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<1e-8);
  assert.doesNotThrow(()=>parseProject(densityProject(next,tool,2)));
  assert.equal(moveCanvasPoints(p,tool,[{path:0,knot:0}],[0,0,0]),p);
});
test('alça externa acompanha o arraste sem deslocar a âncora ou a outra alça',()=>{
  const p=createProject(),tool=base(),hit={path:0,knot:2},before=canvasPaths(p,tool)[0];
  const anchor=before.point(before.curve.knots[2].u),handle=canvasHandlePoint(p,before,2,'outgoing'),other=canvasHandlePoint(p,before,2,'incoming');
  const delta:[number,number,number]=[55,65,20];
  const next=parseProject(moveCanvasHandle(p,tool,hit,'outgoing',delta,true)),after=canvasPaths(next,tool)[0];
  const moved=canvasHandlePoint(next,after,2,'outgoing');
  for(let i=0;i<3;i++)assert.ok(Math.abs(moved[i]-handle[i]-delta[i])<1e-5);
  assert.deepEqual(after.point(after.curve.knots[2].u),anchor);
  assert.deepEqual(canvasHandlePoint(next,after,2,'incoming'),other);
});

test('edições compostas Macro/Meso/Micro regeneram malha fechada, simétrica e determinística',()=>{
  for(const direction of [-1,1]){
    let p=createProject();
    const tools:CanvasTool[]=[
      {...base(),layer:'macro',kind:'envelope',volume:'cabin'},
      {...base(),layer:'meso',kind:'transition'},
      base(),
      {...base(),kind:'profile'},
    ];
    for(const tool of tools){
      const hit={path:0,knot:1};
      p=parseProject(moveCanvasPoints(p,tool,[hit],[0,25*direction,0]));
      p=parseProject(moveCanvasHandle(p,tool,hit,'outgoing',[0,15*direction,8],true));
    }
    const mesh=buildMesh(p);
    assert.deepEqual(validateMesh(mesh),[]);
    assert.deepEqual(mesh,buildMesh(readProject(serializeProject(p))));
    const vertices=new Set<string>();
    const key=(x:number,y:number,z:number)=>`${x.toFixed(6)},${y.toFixed(6)},${(z===0?0:z).toFixed(6)}`;
    for(let i=0;i<mesh.positions.length;i+=3)vertices.add(key(mesh.positions[i],mesh.positions[i+1],mesh.positions[i+2]));
    for(let i=0;i<mesh.positions.length;i+=3)assert.ok(vertices.has(key(mesh.positions[i],mesh.positions[i+1],-mesh.positions[i+2])),'vértice sem correspondente simétrico');
    const edges=new Map<string,number>();
    for(let i=0;i<mesh.indices.length;i+=3)for(let j=0;j<3;j++){
      const a=mesh.indices[i+j],b=mesh.indices[i+(j+1)%3],id=a<b?`${a}:${b}`:`${b}:${a}`;
      edges.set(id,(edges.get(id)??0)+(a<b?1:-1));
    }
    assert.ok([...edges.values()].every(v=>v===0),'orientação inconsistente entre faces vizinhas');
  }
});

test('arcos das design lines pertencem às tampas curvas, com e sem caixas de roda',()=>{
  for(const enabled of [false,true]){
    const p=createProject();p.wheelArches.enabled=enabled;
    const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
    for(const end of ['front','rear'] as const)for(const [index,id] of ['roof-center','roof-edge','shoulder','widest','rocker','underbody'].entries()){
      const a=guidePoint(p,end==='front'?0:1,index),b:[number,number,number]=[a[0],a[1],-a[2]];
      for(const u of [0,.25,.5,.75,1]){
        const point=endArcPoint(end,a,b,u,p.endCaps![end][id as import('../src/core/project.ts').ProfilePointId]??0);
        let found=false;
        for(let i=0;i<mesh.positions.length;i+=3)if(Math.hypot(...point.map((v,j)=>mesh.positions[i+j]-v/1000))<1e-6){found=true;break;}
        assert.ok(found,`${enabled}/${end}/${id}/${u}: arco fora da malha`);
      }
    }
  }
});
test('fechamentos planos e curvos preservam autoria, simetria e fechamento nos limites',()=>{
  for(const enabled of [false,true])for(const depth of [0,400]){
    const p=createProject();p.wheelArches.enabled=enabled;
    for(const end of ['front','rear'] as const)for(const id of ['roof-edge','shoulder','widest','rocker','underbody'] as const)p.endCaps![end][id]=depth;
    const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
    assert.deepEqual(mesh,buildMesh(readProject(serializeProject(p))));
  }
  const old=createProject();delete old.endCaps;
  const restored=readProject(serializeProject(old));assert.equal(restored.endCaps,undefined);
  assert.deepEqual(validateMesh(buildMesh(restored)),[]);
  assert.throws(()=>parseProject({...old,endCaps:{front:{shoulder:401},rear:{}}}));
});

test('linha estrutural forma loop editável com junções compartilhadas e lados simétricos',()=>{
  const tool=base();let p=createProject();
  const check=(project:ReturnType<typeof createProject>)=>{
    const paths=canvasPaths(project,tool);assert.equal(paths.length,4);
    assert.deepEqual(paths[0].point(1),paths[1].point(0));
    assert.deepEqual(paths[1].point(1),paths[2].point(1));
    assert.deepEqual(paths[2].point(0),paths[3].point(1));
    assert.deepEqual(paths[3].point(0),paths[0].point(0));
    const mesh=buildMesh(project);assert.deepEqual(validateMesh(mesh),[]);
    for(const path of [paths[1],paths[3]])for(const u of [.25,.5,.75]){
      const point=path.point(u);let found=false;
      for(let i=0;i<mesh.positions.length;i+=3)if(Math.hypot(...point.map((v,j)=>mesh.positions[i+j]-v/1000))<1e-6){found=true;break;}
      assert.ok(found,'o trecho editado do loop deve pertencer à superfície');
    }

    assert.deepEqual(readProject(serializeProject(project)),parseProject(project));
  };
  check(p);
  p=parseProject(moveCanvasPoints(p,tool,[{path:3,knot:1}],[35,10,25]));check(p);
  const paths=canvasPaths(p,tool),a=paths[3].point(paths[3].curve.knots[1].u),b=paths[3].point(paths[3].curve.knots[3].u);
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]+b[2])<1e-7);
  const old=paths[0].point(0);
  p=parseProject(moveCanvasPoints(p,tool,[{path:3,knot:0}],[0,20,15]));check(p);
  const next=canvasPaths(p,tool)[0].point(0);assert.ok(Math.abs(next[1]-old[1]-20)<1e-7);assert.ok(Math.abs(next[2]-old[2]-15)<1e-7);
  p=parseProject(moveCanvasPoints(p,tool,[{path:2,knot:2}],[0,10,-20]));check(p);
  p=parseProject(moveCanvasHandle(p,tool,{path:1,knot:1},'outgoing',[25,10,20],true));check(p);
  const refined=densityProject(p,tool,2);check(refined);check(densityProject(refined,tool,0));
  const after=canvasPaths(refined,tool),before=canvasPaths(p,tool);
  for(let path=0;path<4;path++)for(let i=0;i<=40;i++)assert.ok(Math.hypot(...before[path].point(i/40).map((v,j)=>v-after[path].point(i/40)[j]))<1e-6);
});

test('edição protegida limita cruzamentos e mantém o movimento possível',()=>{
  const p=createProject(),tool=base(),before=shapePenalty(p);
  const result=editCanvasPoints(p,tool,[{path:0,knot:2}],[0,0,-1800]);
  assert.equal(result.limited,true);assert.ok(shapePenalty(result.project)<=before+1e-6);
  assert.ok(result.project.designBezier!.shoulder!.knots[2].value[1]<0);
  assert.ok(result.project.designBezier!.shoulder!.knots[2].value[1]>-900);
  assert.deepEqual(validateMesh(buildMesh(result.project)),[]);
  const cap=editCanvasPoints(p,tool,[{path:3,knot:1}],[-2000,1000,0]);
  assert.equal(cap.limited,true);assert.ok(shapePenalty(cap.project)<=before+1e-6);
  assert.deepEqual(validateMesh(buildMesh(cap.project)),[]);
});
test('alça extrema mantém proteção da forma com alcance ampliado',()=>{
  const p=createProject(),tool=base(),hit={path:0,knot:2};
  const result=editCanvasHandle(p,tool,hit,'outgoing',[0,3000,0],true);
  assert.equal(result.limited,true);
  const path=canvasPaths(result.project,tool)[0],center=path.point(path.curve.knots[2].u),neighbor=path.point(path.curve.knots[3].u),handle=canvasHandlePoint(result.project,path,2,'outgoing');
  assert.ok(Math.hypot(...handle.map((v,i)=>v-center[i]))<=Math.max(300,Math.hypot(...neighbor.map((v,i)=>v-center[i]))*1.75+80)+.01);
  assert.deepEqual(validateMesh(buildMesh(result.project)),[]);
});

test('silhueta compartilha a ponta com o centro do arco da Greenhouse nas duas extremidades',()=>{
  for(const enabled of [false,true]){
    let p=createProject();p.wheelArches.enabled=enabled;
    const greenhouse={...base(),line:'roof-edge'} as CanvasTool,silhouette={...base(),line:'roof-center'} as CanvasTool;
    const middle=guidePoint(p,.5,0);
    const check=()=>{
      const mesh=buildMesh(p);assert.deepEqual(validateMesh(mesh),[]);
      for(const [t,path] of [[0,3],[1,1]]){
        const center=canvasPaths(p,greenhouse)[path].point(.5),tip=guidePoint(p,t,0);
        assert.ok(Math.hypot(...center.map((v,i)=>v-tip[i]))<1e-7,'ponta separada do arco');
        let vertices=0;for(let i=0;i<mesh.positions.length;i+=3)if(Math.hypot(...center.map((v,j)=>mesh.positions[i+j]-v/1000))<1e-6)vertices++;
        assert.equal(vertices,1,'a superfície deve reutilizar o vértice de junção');
      }
      assert.deepEqual(guidePoint(p,.5,0),middle);
    };
    check();
    for(const path of [3,1]){p=parseProject(moveCanvasPoints(p,greenhouse,[{path,knot:2}],[path===3?-25:25,10,0]));check();}
    for(const knot of [0,5]){
      const t=knot===0?0:1,before=guidePoint(p,t,0),delta:[number,number,number]=[knot===0?-20:20,10,0];
      p=parseProject(moveCanvasPoints(p,silhouette,[{path:0,knot}],delta));check();
      const after=guidePoint(p,t,0);for(let i=0;i<3;i++)assert.ok(Math.abs(after[i]-before[i]-delta[i])<1e-6);
    }
    p=readProject(serializeProject(p));check();
  }
});

test('junções da Greenhouse em X mantêm toda a borda superior do fechamento no arco',()=>{
  for(const enabled of [false,true]){
    let p=createProject();p.wheelArches.enabled=enabled;
    const tool={...base(),line:'roof-edge'} as CanvasTool;
    for(const [knot,dx] of [[0,85],[5,-75]])p=moveCanvasPoints(p,tool,[{path:0,knot}],[dx,12,20]);
    for(const [t,path] of [[0,3],[1,1]]){
      const arc=canvasPaths(p,tool)[path];
      const mesh=buildMesh(p);
      assert.deepEqual(validateMesh(mesh),[]);
      for(let column=0;column<=24;column++){
        const u=column/24,expected=arc.point(u);
        // Amostrar a borda real, não apenas procurar vértices soltos na tampa.
        const profile=sectionProfile(p,sampleSection(p,t),12);
        const row=column<=12?12-column:profile.length-(column-12),actual=profile[row%profile.length];
        assert.ok(Math.hypot(...actual.map((v,j)=>v-expected[j]))<1e-6,`${enabled}/${t}/${u}: borda separada do arco`);
      }
    }
  }
});

test('alças colineares tornam o trecho final reto, inclusive após densidade e reabertura',()=>{
  for(const line of ['shoulder','widest','roof-edge','roof-center'] as const){
    let p=createProject();p.wheelArches.enabled=false;
    const tool={...base(),line},before=canvasPaths(p,tool)[0],a=before.point(.4),b=before.point(.6),vector=b.map((v,j)=>v-a[j]),length2=vector.reduce((sum,v)=>sum+v*v,0);
    const distance=(q:number[])=>{const t=q.reduce((sum,v,j)=>sum+(v-a[j])*vector[j],0)/length2;return Math.hypot(...q.map((v,j)=>v-a[j]-vector[j]*t));};
    for(const [knot,side,t] of [[2,'outgoing',1/3],[3,'incoming',2/3]] as const){
      const path=canvasPaths(p,tool)[0],handle=canvasHandlePoint(p,path,knot,side),target=a.map((v,j)=>v+vector[j]*t);
      const edit=editCanvasHandle(p,tool,{path:0,knot},side,target.map((v,j)=>v-handle[j]) as [number,number,number],true);
      assert.equal(edit.limited,false);p=parseProject(edit.project);
    }
    for(const candidate of [p,readProject(serializeProject(p)),densityProject(p,tool,2)]){
      const path=canvasPaths(candidate,tool)[0];
      for(let i=0;i<=100;i++)assert.ok(distance(path.point(.4+.2*i/100))<1e-6,`${line}: curvatura residual`);
      assert.deepEqual(validateMesh(buildMesh(candidate)),[]);
    }
    const path=canvasPaths(p,tool)[0],mesh=buildMesh(p);
    const corner=({'roof-center':0,'roof-edge':1,shoulder:2,widest:3} as const)[line];let samples=0;
    for(let ring=0;ring<mesh.rings;ring++){const i=(ring*mesh.ringSize+corner*12)*3,q=Array.from(mesh.positions.slice(i,i+3),v=>v*1000),u=q[0]/p.length+.5;if(u<.4||u>.6)continue;assert.ok(distance(q)<.001,'malha divergente da curva');samples++;}assert.ok(samples>0);
  }
});
test('alças colineares também endireitam um perfil com tensão e um arco frontal',()=>{
  for(const kind of ['profile','design'] as const){
    let p=createProject();const tool={...base(),kind};
    if(kind==='profile')p.sections[3].profileControls=p.sections[3].profileControls.map(c=>({...c,crease:false,tension:.5}));
    const pathIndex=kind==='profile'?2:3,first=kind==='profile'?0:1,last=first+1;
    let path=canvasPaths(p,tool)[pathIndex];const lo=path.curve.knots[first].u,hi=path.curve.knots[last].u,a=path.point(lo),b=path.point(hi),v=b.map((value,j)=>value-a[j]);
    for(const [knot,side,t] of [[first,'outgoing',1/3],[last,'incoming',2/3]] as const){path=canvasPaths(p,tool)[pathIndex];const handle=canvasHandlePoint(p,path,knot,side);p=moveCanvasHandle(p,tool,{path:pathIndex,knot},side,a.map((value,j)=>value+v[j]*t-handle[j]) as [number,number,number],true);}
    path=canvasPaths(p,tool)[pathIndex];const length2=v.reduce((sum,value)=>sum+value*value,0);
    for(let i=0;i<=80;i++){const q=path.point(lo+(hi-lo)*i/80),t=q.reduce((sum,value,j)=>sum+(value-a[j])*v[j],0)/length2;assert.ok(Math.hypot(...q.map((value,j)=>value-a[j]-v[j]*t))<1e-6,kind);}
    assert.deepEqual(validateMesh(buildMesh(p)),[]);
  }
});

test('shoulder line pode ultrapassar o capô sem cruzar o perfil e preserva autoria',()=>{
  const p=createProject(),tool={...base(),line:'widest' as const},hit={path:0,knot:1};
  const before=buildMesh(p),result=editCanvasPoints(p,tool,[hit],[0,450,0]);
  assert.equal(result.limited,false);
  const path=canvasPaths(result.project,tool)[0],t=path.curve.knots[hit.knot].u;
  const hood=canvasPaths(result.project,{...tool,line:'roof-center'})[0].point(t);
  assert.ok(path.point(t)[1]>hood[1]+100);
  assert.ok(shapePenalty(result.project)<=shapePenalty(p)+1e-6);
  const restored=readProject(serializeProject(result.project));
  assert.deepEqual(canvasPaths(restored,tool)[0].point(t),path.point(t));
  const mesh=buildMesh(restored);assert.deepEqual(validateMesh(mesh),[]);
  assert.notDeepEqual(mesh.positions,before.positions);
});

test('ombro elevado continua bloqueando cruzamento transversal real',()=>{
  const p=createProject(),tool={...base(),line:'widest' as const};
  const result=editCanvasPoints(p,tool,[{path:0,knot:1}],[0,450,-700]);
  assert.equal(result.limited,true);
  assert.ok(shapePenalty(result.project)<=shapePenalty(p)+1e-6);
  assert.deepEqual(validateMesh(buildMesh(result.project)),[]);
});


test('assoalho acompanha o arco inferior do fechamento após editar junções XYZ',()=>{
  for(const enabled of [false,true]){
    let p=createProject();p.wheelArches.enabled=enabled;
    const tool={...base(),line:'underbody'} as CanvasTool;
    for(const [knot,dx] of [[0,120],[5,-140]])p=moveCanvasPoints(p,tool,[{path:0,knot}],[dx,15,25]);
    for(const [t,path] of [[0,3],[1,1]]){
      const arc=canvasPaths(p,tool)[path],profile=sectionProfile(p,sampleSection(p,t),12);
      for(let column=0;column<=24;column++){
        const expected=arc.point(column/24),actual=profile[60+column];
        assert.ok(Math.hypot(...actual.map((v,j)=>v-expected[j]))<1e-6,`${enabled}/${t}/${column}: assoalho separado do fechamento`);
      }
    }
    assert.deepEqual(validateMesh(buildMesh(p)),[]);
    assert.deepEqual(buildMesh(p),buildMesh(readProject(serializeProject(p))));
  }
});


test('fechamento limita cruzamento vertical e mantém desfazer/refazer do gesto',()=>{
  for(const end of ['front','rear'] as const){
    const p=createHatchbackProject(),path=end==='front'?3:1;
    for(const [line,dy] of [['shoulder',250],['roof-edge',-250]] as const){
      const tool={...base(),line},before=serializeProject(p),result=editCanvasPoints(p,tool,[{path,knot:2}],[0,dy,0]);
      assert.equal(result.limited,true,`${end}/${line}: cruzamento não limitado`);
      assert.equal(serializeProject(p),before,'o estudo de origem não pode ser reescrito');
      assert.ok(shapePenalty(result.project)<=shapePenalty(p)+1e-6);
      const upper=canvasPaths(result.project,{...tool,line:'roof-edge'})[path],lower=canvasPaths(result.project,{...tool,line:'shoulder'})[path];
      for(let i=0;i<=32;i++)assert.ok(upper.point(i/32)[1]-lower.point(i/32)[1]>=7.99,'a tampa ficou invertida');
      assert.deepEqual(validateMesh(buildMesh(result.project)),[]);
      const history=History.commit(History.change(History.begin(History.history(p)),result.project));
      assert.equal(history.past.length,1);assert.deepEqual(History.undo(history).present,p);
      assert.deepEqual(History.redo(History.undo(history)).present,result.project);
    }
  }
});


test('junções traseiras da Greenhouse baixam sem arrastar o centro nem produzir overshoot',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/greenhouse-rear-junction.caebody',import.meta.url),'utf8')),tool={...base(),line:'roof-edge'} as CanvasTool,before=canvasPaths(p,tool),serialized=serializeProject(p),knot=before[0].curve.knots.length-1;
 const result=editCanvasPoints(p,tool,[{path:0,knot}],[0,-53,0]),after=canvasPaths(result.project,tool);
 assert.equal(result.limited,false);assert.ok(Math.abs(after[1].point(0)[1]-before[1].point(0)[1]+53)<1e-6);
 for(const u of [.25,.5,.75])assert.ok(Math.abs(after[1].point(u)[1]-before[1].point(u)[1])<1e-6);
 const heights=Array.from({length:65},(_,i)=>after[1].point(i/64)[1]);assert.ok(Math.max(...heights)-Math.min(...heights)<.01,'o arco deve poder ficar horizontal');
 assert.deepEqual(after[0].point(1),after[1].point(0));assert.deepEqual(after[1].point(1),after[2].point(1));assert.deepEqual(result.project.sections,p.sections);assert.equal(serializeProject(p),serialized);assert.deepEqual(readProject(serializeProject(result.project)),result.project);assert.deepEqual(validateMesh(buildMesh(result.project)),[]);
 const h=History.change(History.history(p),result.project);assert.deepEqual(History.undo(h).present,p);assert.deepEqual(History.redo(History.undo(h)).present,result.project);
});

test('transladar o loop inteiro move os arcos uma única vez e conserva as alças',()=>{
 const p=readProject(readFileSync(new URL('./fixtures/greenhouse-rear-junction.caebody',import.meta.url),'utf8')),tool={...base(),line:'roof-edge'} as CanvasTool,paths=canvasPaths(p,tool),selection=paths.flatMap((path,i)=>path.curve.knots.map((_,knot)=>({path:i,knot}))),result=editCanvasPoints(p,tool,selection,[0,20,0]),after=canvasPaths(result.project,tool);
 assert.equal(result.limited,false);for(const index of [1,3])for(let i=0;i<=16;i++)assert.ok(Math.abs(after[index].point(i/16)[1]-paths[index].point(i/16)[1]-20)<1e-6);
 const before=p.endBezier!.rear!['roof-edge']!,curve=result.project.endBezier!.rear!['roof-edge']!;curve.knots.forEach((k,i)=>{for(const field of ['value','incoming','outgoing'] as const)k[field].forEach((v,j)=>assert.ok(Math.abs(v-before.knots[i][field][j])<1e-9));});
});


test('junção lateral também oferece o plano transversal do arco',()=>{
 const p=createProject(),path=canvasPaths(p,{...base(),line:'roof-edge'})[0];assert.deepEqual(canvasPlanes(path),['XY','XZ']);assert.ok(canvasPlanes(path,0).includes('YZ'));assert.ok(canvasPlanes(path,path.curve.knots.length-1).includes('YZ'));assert.deepEqual(canvasPlanes(path,2),['XY','XZ']);
});
