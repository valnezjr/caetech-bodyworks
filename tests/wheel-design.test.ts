import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createProject,parseProject,readProject,serializeProject} from '../src/core/project.ts';
import {buildMesh,validateMesh,wheelArchIssues,deformBodyPoint,sampleSection,sectionPoints,surfaceAtHeight,surfaceProfilePoint} from '../src/core/geometry.ts';
import {archCenter,cutoutHeight,cutoutPoints,cutoutShapes,defaultWheelDesign,fenderProfiles,fenderStyles,lipStyles,openingHeight,wheelDesign,withWheelDesign,fenderFalloff,fenderSectionAt,wheelDesignOffset,sampleCutout,fitFenderToBody,fenderGuidePoint,wheelShoulderHeight} from '../src/core/wheel-design.ts';
import {createBodyProjector} from '../src/core/body-projection.ts';
import {defaultFenderContour,defaultFenderProfile,normalizeFenderContour,normalizeFenderProfile,fenderProfileAt} from '../src/core/fender-curves.ts';
import {refineWheelMesh} from '../src/core/wheel-refinement.ts';
import {buildArchedMesh} from '../src/core/wheel-arches.ts';
import * as History from '../src/core/history.ts';
import {wheelBodyNormal} from '../src/core/wheel-surface-normals.ts';
import {wheelSurfacePoint} from '../src/core/geometry.ts';
import {createBodyPreset,bodyPresets} from '../src/core/body-presets.ts';
const hash=(p:ReturnType<typeof createProject>)=>createHash('sha256').update(Buffer.from(buildMesh(p).positions.buffer)).digest('hex');
test('transições chegam à carroceria sem salto de tangente ou curvatura no campo de relevo',()=>{
  const f=defaultWheelDesign().fender;
  for(const profile of Object.keys(fenderProfiles) as (keyof typeof fenderProfiles)[])for(const integration of ['integrated','defined','overlaid','extended'] as const){
    f.profile=profile;f.integration=integration;const h=1e-5;
    const at=(q:number)=>fenderFalloff(f,q,1);
    assert.equal(at(1),0);assert.equal(at(1.1),0);
    assert.ok(Math.abs((at(1)-at(1-h))/h)<.001,`${profile}/${integration}: salto de tangente`);
    assert.ok(Math.abs((at(1)-2*at(1-h)+at(1-2*h))/(h*h))<.2,`${profile}/${integration}: salto de curvatura`);
    for(let i=0;i<=100;i++)assert.ok(at(i/100)>=0&&at(i/100)<=1);
  }
});
test('seções do fender interpolam com tangente contínua sem ultrapassar seus controles',()=>{
  const sections=defaultWheelDesign().fender.sections;
  sections.forEach((s,i)=>{s.projection=[.4,1.5,.7,.8,1.8,.5,1][i];s.influence=[.5,1.5,1.2,.7,1.8,1.2,1][i];});
  for(const key of ['projection','influence'] as const){
    for(const s of sections.slice(1,-1)){
      const h=1e-6,center=fenderSectionAt(sections,s.u,key),left=(center-fenderSectionAt(sections,s.u-h,key))/h,right=(fenderSectionAt(sections,s.u+h,key)-center)/h;
      assert.ok(Math.abs(left-right)<.002,'a passagem entre seções criou uma quina');
    }
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<=20;j++){
      const a=sections[i],b=sections[i+1],v=fenderSectionAt(sections,a.u+(b.u-a.u)*j/20,key);
      assert.ok(v>=Math.min(a[key],b[key])-1e-10&&v<=Math.max(a[key],b[key])+1e-10);
    }
  }
});
test('refino local preserva fechamento, materiais e a forma sem musculatura ativa',()=>{
  const p=createProject(),d=defaultWheelDesign();d.fender.enabled=true;d.fender.projection=0;
  const source=withWheelDesign(p,'front',d),base=buildMesh(source);
  assert.equal(refineWheelMesh(base,source),base);
  d.fender.projection=90;const next=withWheelDesign(p,'front',d),refined=refineWheelMesh(base,next);
  assert.ok(refined.positions.length>base.positions.length);
  assert.deepEqual(validateMesh(refined),[]);assert.equal(refined.regions!.length,refined.indices.length/3);
  assert.deepEqual(validateMesh(buildMesh(next)),[]);
  const restored=readProject(serializeProject(next));assert.deepEqual(buildMesh(restored),buildMesh(next));
});
test('arquivos anteriores preservam forma e personalização de um eixo não altera a autoria do outro',()=>{
  const p=createProject(),legacy=buildMesh(p);
  assert.deepEqual(buildMesh(withWheelDesign(p,'front',defaultWheelDesign())),legacy);
  const d=defaultWheelDesign();d.width=960;d.height=410;d.depth=300;d.offset=60;
  const next=parseProject(withWheelDesign(p,'front',d));
  assert.equal(wheelDesign(next,'rear').width,760);
  assert.equal(archCenter(next,'front')-archCenter(p,'front'),60);
  assert.notDeepEqual(buildMesh(next).positions,legacy.positions);
  assert.deepEqual(validateMesh(buildMesh(next)),[]);
  assert.deepEqual(readProject(serializeProject(next)),next);
  assert.deepEqual(buildMesh(readProject(serializeProject(next))),buildMesh(next));
  let h=History.history(p);h=History.change(h,next);assert.deepEqual(History.undo(h).present,p);
  assert.deepEqual(History.redo(History.undo(h)).present,next);
});
test('nove recortes e pontos locais geram aberturas fechadas e simétricas',()=>{
  for(const shape of Object.keys(cutoutShapes) as (keyof typeof cutoutShapes)[]){
    const d=defaultWheelDesign();d.shape=shape;d.points=cutoutPoints(shape);
    const p=parseProject(withWheelDesign(createProject(),'front',d)),m=buildMesh(p);
    assert.deepEqual(wheelArchIssues(p),[],shape);assert.deepEqual(validateMesh(m),[],shape);
    const vertices=new Set<string>();
    const key=(x:number,y:number,z:number)=>[x,y,z].map(v=>(Math.abs(v)<1e-7?0:v).toFixed(5)).join(':');
    for(let i=0;i<m.positions.length;i+=3)vertices.add(key(m.positions[i],m.positions[i+1],m.positions[i+2]));
    for(let i=0;i<m.positions.length;i+=3)assert.ok(vertices.has(key(m.positions[i],m.positions[i+1],-m.positions[i+2])),shape);
  }
  const d=defaultWheelDesign();d.shape='custom';d.points[4].height=1.2;
  const p=withWheelDesign(createProject(),'front',d);
  assert.equal(openingHeight(p,'front',archCenter(p,'front')),d.centerHeight+d.height*1.2);
  assert.deepEqual(validateMesh(buildMesh(p)),[]);
});
test('fenders têm forma independente da abertura e seis perfis com geometria distinta',()=>{
  const d=defaultWheelDesign();d.centerHeight=250;d.height=260;d.fender.enabled=true;d.fender.height=330;
  const p=withWheelDesign(createProject(),'front',d),baseOpening=openingHeight(p,'front',archCenter(p,'front'));
  const styles=new Set<string>(),profiles=new Set<string>();
  for(const style of Object.keys(fenderStyles) as (keyof typeof fenderStyles)[]){
    d.fender.style=style;const next=withWheelDesign(p,'front',d);
    assert.equal(openingHeight(next,'front',archCenter(next,'front')),baseOpening);
    assert.deepEqual(validateMesh(buildMesh(next)),[],style);styles.add(hash(next));
  }
  assert.equal(styles.size,6);
  for(const profile of Object.keys(fenderProfiles) as (keyof typeof fenderProfiles)[]){
    d.fender.profile=profile;const next=withWheelDesign(p,'front',d);
    assert.deepEqual(validateMesh(buildMesh(next)),[],profile);profiles.add(hash(next));
  }
  assert.equal(profiles.size,6);
  const rearX=archCenter(p,'rear'),frontX=archCenter(p,'front');
  assert.deepEqual(deformBodyPoint(p,[rearX,800,900]),[rearX,800,900]);
  const shoulder=sectionPoints(p,sampleSection(p,frontX/p.length+.5))[3][1];
  assert.ok(deformBodyPoint(p,[frontX,shoulder-40,900])[2]>900);
  assert.equal(deformBodyPoint(p,[frontX,shoulder+40,900])[2],900);
});
test('acabamentos da borda alteram a malha e preservam caixas com profundidades independentes',()=>{
  const hashes=new Set<string>();
  for(const style of Object.keys(lipStyles) as (keyof typeof lipStyles)[]){
    const d=defaultWheelDesign();d.lip={style,width:60,projection:20};
    let p=withWheelDesign(createProject(),'front',d);p=withWheelDesign(p,'rear',{...d,depth:350});
    assert.deepEqual(validateMesh(buildMesh(p)),[],style);hashes.add(hash(p));
  }
  assert.equal(hashes.size,6);
});
test('seções locais, copiar e desativar preservam os controles e rejeitam contornos inválidos',()=>{
  const d=defaultWheelDesign();d.centerHeight=250;d.height=260;d.fender.enabled=true;d.fender.height=330;
  let p=withWheelDesign(createProject(),'front',d);const before=hash(p);
  d.fender.sections[3].projection=.2;p=withWheelDesign(p,'front',d);
  assert.notEqual(hash(p),before);
  const copy=withWheelDesign(p,'rear',wheelDesign(p,'front'));assert.deepEqual(wheelDesign(copy,'front'),wheelDesign(copy,'rear'));
  d.fender.sections[3].projection=1;assert.equal(wheelDesign(copy,'rear').fender.sections[3].projection,.2);
  p.wheelArches.enabled=false;const plain=createProject();plain.wheelArches.enabled=false;
  assert.deepEqual(buildMesh(p),buildMesh(plain));
  for(const axle of ['front','rear'] as const)p=withWheelDesign(p,axle,{...d,enabled:false});
  p.wheelArches.enabled=true;assert.deepEqual(validateMesh(buildMesh(p)),[]);
  const invalid=structuredClone(copy);invalid.wheelArches.axles!.front!.points[3].u=0;
  assert.throws(()=>parseProject(invalid));
  invalid.wheelArches.axles!.front!.points[3].u=.375;invalid.wheelArches.axles!.front!.width=NaN;assert.throws(()=>parseProject(invalid));
  const huge=structuredClone(copy);huge.wheelArches.axles!.front!.height=600;huge.wheelArches.axles!.front!.centerHeight=500;
  huge.wheelArches.axles!.front!.shape='custom';huge.wheelArches.axles!.front!.points[4].height=1.5;
  assert.ok(wheelArchIssues(huge).length>0);
  assert.ok(cutoutHeight(defaultWheelDesign(),.5)>0);
});


test('para-lama e borda terminam antes da Shoulder Line e acompanham sua edição',()=>{
  const d=defaultWheelDesign();d.fender.enabled=true;d.fender.height=800;d.fender.influence=500;
  d.lip={style:'rounded',width:80,projection:30};
  const p=withWheelDesign(createProject(),'front',d),x=archCenter(p,'front');
  const shoulder=sectionPoints(p,sampleSection(p,x/p.length+.5))[3][1];
  assert.equal(wheelDesignOffset(p,[x,shoulder,900]),0);
  assert.equal(wheelDesignOffset(p,[x,shoulder+50,900]),0);
  assert.ok(wheelDesignOffset(p,[x,shoulder-40,900])>0);
  const lowered=structuredClone(p);lowered.designBezier={widest:{density:0,knots:[{u:0,value:[-50,0],incoming:[-50,0],outgoing:[-50,0]},{u:1,value:[-50,0],incoming:[-50,0],outgoing:[-50,0]}]}};
  assert.equal(wheelDesignOffset(lowered,[x,shoulder-25,900]),0);
});

test('retorno interno da borda é reto e não infla o fundo da caixa',()=>{
  const d=defaultWheelDesign();d.centerHeight=250;d.height=260;d.fender.enabled=true;d.lip={style:'rounded',width:40,projection:25};
  const p=withWheelDesign(createProject(),'front',d),x=archCenter(p,'front'),y=openingHeight(p,'front',x);
  const section=sectionPoints(p,sampleSection(p,x/p.length+.5));
  const edge=surfaceAtHeight(p,sampleSection(p,x/p.length+.5),y).point[2];
  const inner=Math.max(80,edge-d.depth),outer=wheelDesignOffset(p,[x,y,edge]);
  assert.ok(outer>0);assert.equal(wheelDesignOffset(p,[x,y,inner]),0);
  for(const u of [.25,.5,.75])assert.ok(Math.abs(wheelDesignOffset(p,[x,y,inner+(edge-inner)*u])-outer*u)<1e-6,'a parede não pode ganhar barriga');

});


test('recorte preserva o perfil externo original em vez de recalcular sua curvatura',()=>{
  const p=createProject(),d=defaultWheelDesign();
  p.sections.forEach(s=>s.profileControls.forEach(c=>{c.crease=false;c.tension=.8;}));
  const source=withWheelDesign(p,'front',d),mesh=buildMesh(source);
  let checked=0;
  for(let id=0;id<mesh.positions.length/3;id++){
    const t=mesh.uv[id*2],k=Math.round(mesh.uv[id*2+1]*192),segment=Math.floor(k/12),v=(k%12)/12;
    if(segment>=5||t<.15||t>.25)continue;
    const s=sampleSection(source,t),corners=sectionPoints(source,s),x=(t-.5)*source.length,cut=surfaceAtHeight(source,s,openingHeight(source,'front',x));
    if(segment>cut.segment)continue;
    const expected=surfaceProfilePoint(source,s,segment,corners[segment],corners[segment+1],segment===cut.segment?v*cut.u:v);
    const actual=Array.from(mesh.positions.subarray(id*3,id*3+3),n=>n*1000);
    assert.ok(Math.hypot(...actual.map((n,j)=>n-expected[j]))<.02,'o recorte mudou a superfície acima da abertura');checked++;
  }
  assert.ok(checked>20);assert.deepEqual(validateMesh(mesh),[]);
});


test('recorte usa a superfície editada sem substituir a carroceria por uma referência neutra',()=>{
  const p=createProject(),x=archCenter(p,'front'),t=x/p.length+.5,y=openingHeight(p,'front',x);
  const original=surfaceAtHeight(p,sampleSection(p,t),y).point,edited=structuredClone(p);
  const curve={density:0,knots:[{u:0,value:[0,100],incoming:[0,100],outgoing:[0,100]},{u:1,value:[0,100],incoming:[0,100],outgoing:[0,100]}]} as const;
  edited.designBezier={shoulder:structuredClone(curve),widest:structuredClone(curve),rocker:structuredClone(curve)} as typeof edited.designBezier;
  const rim=surfaceAtHeight(edited,sampleSection(edited,t),y).point;
  assert.ok(rim[2]-original[2]>50,'o recorte não deve restaurar outra carroceria ao redor da roda');
  assert.equal(rim[1],y);assert.deepEqual(validateMesh(buildMesh(edited)),[]);
});

test('alargador separado preserva o body e exporta peças fechadas e simétricas',()=>{
  const d=defaultWheelDesign();d.fender.construction='separate';d.fender.enabled=false;
  const p=withWheelDesign(createProject(),'front',d),before=buildMesh(p);
  d.fender.enabled=true;let next=withWheelDesign(p,'front',d),mesh=buildMesh(next);
  assert.deepEqual(mesh.positions,before.positions);assert.deepEqual(mesh.indices,before.indices);
  assert.equal(mesh.parts?.length,2);assert.deepEqual(validateMesh(mesh),[]);
  const [left,right]=mesh.parts!;
  for(const part of mesh.parts!){
    const edges=new Map<string,number>();
    for(let i=0;i<part.mesh.indices.length;i+=3)for(let e=0;e<3;e++){
      const a=part.mesh.indices[i+e],b=part.mesh.indices[i+(e+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`;
      edges.set(key,(edges.get(key)??0)+(a<b?1:-1));
    }
    assert.ok([...edges.values()].every(value=>value===0),'orientação inconsistente na espessura da peça');
  }
  for(let i=0;i<left.mesh.positions.length;i+=3){assert.equal(left.mesh.positions[i],right.mesh.positions[i]);assert.equal(left.mesh.positions[i+1],right.mesh.positions[i+1]);assert.equal(left.mesh.positions[i+2],-right.mesh.positions[i+2]);}
  const original=left.mesh.positions;d.fender.projection=110;d.lip={style:'rolled',width:45,projection:20};
  next=withWheelDesign(p,'front',d);mesh=buildMesh(next);
  assert.deepEqual(mesh.positions,before.positions);assert.deepEqual(mesh.indices,before.indices);assert.notDeepEqual(mesh.parts![0].mesh.positions,original);
  assert.deepEqual(buildMesh(readProject(serializeProject(next))),mesh);
  assert.throws(()=>parseProject({...next,wheelArches:{...next.wheelArches,axles:{front:{...d,fender:{...d.fender,construction:'invalid'}}}}}));
});

test('Character Lines preservam o núcleo do alargador e podem ajustar apenas seu assentamento',()=>{
  const d=defaultWheelDesign();d.fender={...d.fender,construction:'separate',enabled:true};
  const p=withWheelDesign(createProject(),'front',d),before=buildMesh(p);
  p.characterLines=[{id:'separate-line',name:'Relevo lateral',enabled:true,depth:70,influence:200,continuity:.7,points:[{t:0,height:650},{t:1,height:700}]}];
  const after=buildMesh(p);
  for(let part=0;part<before.parts!.length;part++){
    const a=before.parts![part].mesh,b=after.parts![part].mesh;
    for(let i=0;i<a.positions.length/3;i++)if(a.uv[i*2+1]<=.6)assert.deepEqual(b.positions.subarray(i*3,i*3+3),a.positions.subarray(i*3,i*3+3));
  }
  assert.notDeepEqual(after.positions,before.positions);assert.deepEqual(validateMesh(after),[]);
  p.wheelArches.enabled=false;assert.equal(buildMesh(p).parts,undefined);
});


test('ombro autoral ajusta a faixa da peça separada preservando parâmetros e continuidade',()=>{
  const d=defaultWheelDesign();d.fender={...d.fender,construction:'separate',enabled:true};
  const p=withWheelDesign(createProject(),'front',d),before=buildMesh(p).parts![0].mesh;
  const curve={density:0,knots:[{u:0,value:[0,0],incoming:[0,0],outgoing:[0,0]},{u:.3,value:[50,150],incoming:[50,150],outgoing:[50,150]},{u:1,value:[0,0],incoming:[0,0],outgoing:[0,0]}]} as const;
  p.designBezier={shoulder:structuredClone(curve),widest:structuredClone(curve)} as typeof p.designBezier;
  const mesh=buildMesh(p),after=mesh.parts![0].mesh;
  assert.deepEqual(wheelDesign(p,'front'),d);
  assert.notDeepEqual(after.positions,before.positions);
  for(let row=0;row<after.rings;row++){
    const anchor=row*after.ringSize,edge=anchor+after.ringSize-1;
    const x=after.positions[edge*3]*1000,y=after.positions[edge*3+1]*1000;
    assert.ok(y<=Math.max(after.positions[anchor*3+1]*1000+20,wheelShoulderHeight(p,x)-20)+.01);
  }
  for(let row=13;row<108;row++)for(let column=0;column<=6;column++){
    const id=row*after.ringSize+column,previous=id-after.ringSize;
    assert.ok(Math.hypot(...[0,1,2].map(axis=>(after.positions[id*3+axis]-after.positions[previous*3+axis])*1000))<40);
  }
  assert.deepEqual(validateMesh(mesh),[]);
});


test('borda externa do alargador assenta no body real, sem afastamento uniforme',()=>{
  const d=defaultWheelDesign();d.fender={...d.fender,construction:'separate',enabled:true,width:d.width+100,height:d.height+60,influence:80};
  const p=withWheelDesign(createProject(),'front',d),mesh=buildMesh(p),contact=createBodyProjector(mesh);
  for(const part of mesh.parts!){
    const m=part.mesh,layerSize=m.rings*m.ringSize,side=part.id.endsWith('--1')?-1:1;
    for(let row=0;row<m.rings;row++){
      const id=row*m.ringSize+m.ringSize-1,x=m.positions[id*3]*1000,y=m.positions[id*3+1]*1000;
      const surface=contact(x,y),outside=side*m.positions[id*3+2]*1000,inside=side*m.positions[(id+layerSize)*3+2]*1000;
      assert.ok(Math.abs(outside-surface[2]-.5)<.002,'fresta na borda externa');
      assert.ok(Math.abs(inside-surface[2]+2.5)<.002,'a espessura precisa entrar na chapa');
    }
  }
  assert.deepEqual(validateMesh(mesh),[]);
});

test('Esportivo e Box mantêm o núcleo contínuo e a faixa externa sobre a lateral',()=>{
  for(const preset of [
    {style:'organic',profile:'hard',integration:'defined',projection:70,width:940,height:480,influence:180,softness:.6},
    {style:'box',profile:'soft',integration:'integrated',projection:75,width:980,height:490,influence:200,softness:.8},
  ] as const){
    const d=defaultWheelDesign();d.fender={...d.fender,...preset,construction:'separate',enabled:true};
    const p=withWheelDesign(createProject(),'front',d),mesh=buildMesh(p),part=mesh.parts![0].mesh,contact=createBodyProjector(mesh);
    for(let row=13;row<108;row++)for(let column=0;column<=6;column++){
      const id=row*part.ringSize+column,previous=id-part.ringSize;
      const distance=Math.hypot(...[0,1,2].map(axis=>(part.positions[id*3+axis]-part.positions[previous*3+axis])*1000));
      assert.ok(distance<40,`${preset.style}: salto abrupto no núcleo (${distance} mm)`);
    }
    for(let row=0;row<part.rings;row++){
      const id=row*part.ringSize+part.ringSize-1,x=part.positions[id*3]*1000,y=part.positions[id*3+1]*1000;
      assert.ok(contact.contains(x,y),`${preset.style}: assentamento fora da chapa`);
    }
    assert.deepEqual(validateMesh(mesh),[]);
  }
});

test('contorno Bézier muda só a peça e preserva a borda da roda, histórico e arquivo',()=>{
  const d=defaultWheelDesign();d.fender={...d.fender,enabled:true,construction:'separate'};
  const p=withWheelDesign(createProject(),'front',d),before=buildMesh(p),curve=defaultFenderContour();
  curve.knots[2].value=[-100,0];curve.knots[2].incoming=[-100,0];curve.knots[2].outgoing=[-100,0];
  curve.knots[1].value[1]=-20;
  d.fender.contourBezier=normalizeFenderContour(curve);
  const next=withWheelDesign(p,'front',d),mesh=buildMesh(next);
  assert.deepEqual(mesh.positions,before.positions);assert.deepEqual(mesh.indices,before.indices);
  assert.notDeepEqual(mesh.parts![0].mesh.positions,before.parts![0].mesh.positions);
  for(let part=0;part<2;part++){
    const a=before.parts![part].mesh,b=mesh.parts![part].mesh;
    for(let id=0;id<a.positions.length/3;id++)if(a.uv[id*2+1]===0)assert.deepEqual(b.positions.subarray(id*3,id*3+3),a.positions.subarray(id*3,id*3+3));
  }
  assert.deepEqual(validateMesh(mesh),[]);assert.deepEqual(buildMesh(readProject(serializeProject(next))),mesh);
  const history=History.change(History.history(p),next);assert.deepEqual(History.undo(history).present,p);assert.deepEqual(History.redo(History.undo(history)).present,next);
});

test('perfil global e seções Bézier refinam frente/topo/traseira sem alterar o body',()=>{
  const d=defaultWheelDesign();d.fender={...d.fender,enabled:true,construction:'separate'};
  const p=withWheelDesign(createProject(),'front',d),baseline=buildMesh(p),curve=defaultFenderProfile(d.fender);
  for(const field of ['value','incoming','outgoing'] as const)curve.knots[2][field]=[80,0];
  d.fender.profileBezier=normalizeFenderProfile(curve);let next=withWheelDesign(p,'front',d),global=buildMesh(next);
  assert.deepEqual(global.positions,baseline.positions);assert.notDeepEqual(global.parts![0].mesh.positions,baseline.parts![0].mesh.positions);
  const local=structuredClone(d.fender.profileBezier);
  for(const field of ['value','incoming','outgoing'] as const)local.knots[2][field]=[100,0];
  d.fender.sections[3].profileBezier=local;next=withWheelDesign(p,'front',d);const refined=buildMesh(next),a=global.parts![0].mesh,b=refined.parts![0].mesh;
  const at=(mesh:typeof a,row:number)=>mesh.positions[(row*mesh.ringSize+mesh.ringSize/2-.5)*3+2];
  assert.equal(at(a,0),at(b,0));assert.equal(at(a,120),at(b,120));assert.ok(at(b,60)-at(a,60)>.005,'o topo não recebeu seu perfil próprio');
  assert.deepEqual(refined.positions,baseline.positions);assert.deepEqual(validateMesh(refined),[]);
  const restored=readProject(serializeProject(next));assert.deepEqual(restored.wheelArches.axles!.front!.fender,d.fender);
  assert.deepEqual(buildMesh(restored),refined);
  for(let u=0;u<=1;u+=.025)for(let v=0;v<=1;v+=.025){const value=fenderProfileAt(d.fender,u,v);assert.ok(value>=-1e-9&&value<=1.35+1e-9);}
});

test('assentamento editável fecha a borda e curvas inválidas não entram no projeto',()=>{
  const d=defaultWheelDesign();d.fender={...d.fender,enabled:true,construction:'separate',profileBezier:defaultFenderProfile(d.fender)};
  const p=withWheelDesign(createProject(),'front',d),before=buildMesh(p);d.fender.joinStart=.35;
  const next=withWheelDesign(p,'front',d),mesh=buildMesh(next);assert.notDeepEqual(mesh.parts![0].mesh.positions,before.parts![0].mesh.positions);assert.deepEqual(validateMesh(mesh),[]);
  const contact=createBodyProjector(mesh),part=mesh.parts![0].mesh;
  for(let row=0;row<part.rings;row++){const id=row*part.ringSize+part.ringSize-1,x=part.positions[id*3]*1000,y=part.positions[id*3+1]*1000;assert.ok(Math.abs(part.positions[id*3+2]*1000-contact(x,y)[2]-.5)<.002);}
  const invalid=structuredClone(d);invalid.fender.profileBezier!.knots[1].value[0]=200;
  assert.throws(()=>parseProject(withWheelDesign(p,'front',invalid)),/Perfil Bézier/);
  invalid.fender.profileBezier=defaultFenderProfile(d.fender);invalid.fender.profileBezier.knots[0].value[0]=50;
  assert.throws(()=>parseProject(withWheelDesign(p,'front',invalid)),/Extremos/);
  invalid.fender.preserveRim=false;assert.doesNotThrow(()=>parseProject(withWheelDesign(p,'front',invalid)));
  invalid.fender.contourBezier=defaultFenderContour();invalid.fender.contourBezier.knots[1].value[0]=200;
  assert.throws(()=>parseProject(withWheelDesign(p,'front',invalid)),/Contorno Bézier/);
});

test('contorno adaptativo limita facetas e preserva nós em ajustes estreitos',()=>{
  for(const shape of Object.keys(cutoutShapes) as (keyof typeof cutoutShapes)[]){
    const d=defaultWheelDesign();d.shape=shape;d.points=cutoutPoints(shape);d.width=1200;d.height=600;
    if(shape==='custom')d.points.splice(4,0,{u:.493,height:1.35,smooth:true});
    const contour=sampleCutout(d);
    for(const knot of d.points)assert.ok(contour.some(q=>Math.abs(q.u-knot.u)<1e-9));
    for(let i=1;i<contour.length;i++){
      const a=contour[i-1],b=contour[i],dx=b.x-a.x,dy=b.y-a.y;
      for(let k=1;k<20;k++){
        const u=a.u+(b.u-a.u)*k/20,x=(u-.5)*d.width,y=cutoutHeight(d,u);
        assert.ok(Math.abs(dx*(y-a.y)-dy*(x-a.x))/Math.hypot(dx,dy)<.4,shape);
      }
    }
    const p=withWheelDesign(createProject(),'front',d);
    // O caso alto precisa de uma carroceria que comporte o recorte.
    p.sections=p.sections.map(s=>({...s,roof:s.roof+300}));
    assert.deepEqual(validateMesh(buildMesh(p)),[],shape);
  }
});

test('refino captura borda estreita entre os vértices e o meio da aresta',()=>{
  const d=defaultWheelDesign();d.centerHeight=250;d.height=260;d.lip={style:'rounded',width:10,projection:20};
  const p=withWheelDesign(createProject(),'front',d),x=archCenter(p,'front')/1000;
  const y=(d.centerHeight+d.height-25)/1000;
  const mesh={positions:new Float32Array([x,y,.9,x,y+.1,.9,x+.1,y,.9]),
    indices:new Uint32Array([0,1,2]),uv:new Float32Array([0,0,0,1,1,0]),ringSize:3,rings:1,regions:new Uint8Array([0])};
  const a=[x*1000,y*1000,900] as [number,number,number],b=[x*1000,(y+.1)*1000,900] as [number,number,number];
  assert.equal(wheelDesignOffset(p,a),0);assert.equal(wheelDesignOffset(p,b),0);
  assert.equal(wheelDesignOffset(p,[a[0],a[1]+50,a[2]]),0);
  assert.ok(wheelDesignOffset(p,[a[0],a[1]+25,a[2]])>1);
  const refined=refineWheelMesh(mesh,p);
  assert.ok(Array.from({length:refined.positions.length/3},(_,i)=>i).some(i=>
    Math.abs(refined.positions[i*3]-x)<1e-6&&Math.abs(refined.positions[i*3+1]-(y+.05))<1e-6));
  assert.equal(refined.regions!.length,refined.indices.length/3);
});

test('normal autoral da lateral aponta para fora e coincide com o plano sem relevo',()=>{
  const p=createProject();p.sections=p.sections.map(s=>({...s,width:1800,roof:1200,shoulder:900,roofRatio:.8}));
  for(const segment of [0,1,2,3,4]){
    const s=sampleSection(p,.5),a=wheelSurfacePoint(p,s,segment,.3),b=wheelSurfacePoint(p,s,segment,.7);
    const expected=[0,b[2]-a[2],a[1]-b[1]],length=Math.hypot(...expected),n=wheelBodyNormal(p,.5,segment,.5);
    assert.ok(n.reduce((sum,v,i)=>sum+v*expected[i]/length,0)>.99999);
    assert.ok(n[2]>=-1e-6);
  }
  assert.equal(wheelBodyNormal(p,.5,0,0)[2],0);
});

test('ajuste da crista cabe na chapa e preserva abertura, projeção, outro eixo e arquivo',()=>{
  for(const {id} of bodyPresets)for(const axle of ['front','rear'] as const){
    const p=createBodyPreset(id),d=wheelDesign(p,axle);d.fender.enabled=true;d.fender.projection=100;
    const source=withWheelDesign(p,axle,d),fit=fitFenderToBody(source,axle);assert.ok(fit,id);
    const next=withWheelDesign(source,axle,{...d,fender:{...d.fender,...fit}}),updated=wheelDesign(next,axle);
    assert.deepEqual({...updated,fender:d.fender},d);assert.equal(updated.fender.projection,100);
    assert.deepEqual(wheelDesign(next,axle==='front'?'rear':'front'),wheelDesign(source,axle==='front'?'rear':'front'));
    for(let i=1;i<64;i++){
      const [dx,y]=fenderGuidePoint(updated,i/64),x=archCenter(next,axle)+dx;
      const shoulder=wheelSurfacePoint(next,sampleSection(next,x/next.length+.5),3,0)[1];
      assert.ok(y<=shoulder-79.9,`${id}/${axle}: crista espremida contra o ombro`);
    }
    const h=History.change(History.history(source),next);assert.deepEqual(History.undo(h).present,source);
    assert.deepEqual(readProject(serializeProject(next)),next);
  }
});

test('uma faixa instável não descarta o refino das demais regiões da carroceria',()=>{
  const d=defaultWheelDesign();d.centerHeight=250;d.height=260;d.fender={...d.fender,enabled:true,style:'asymmetric',profile:'overfender',height:330};
  const p=withWheelDesign(createProject(),'front',d),mesh=buildMesh(p);
  assert.deepEqual(validateMesh(mesh),[]);assert.equal(mesh.bodyNormals!.length,mesh.positions.length);
  for(let i=0;i<mesh.bodyNormals!.length;i++)assert.ok(Number.isFinite(mesh.bodyNormals![i]));
  // Comparar com a malha de recorte antes da subdivisão, no mesmo projeto.
  const raw=buildArchedMesh(p,6,t=>sampleSection(p,t));
  assert.ok(mesh.indices.length>raw.indices.length,'o caso delicado desativou todo o refino');
});
