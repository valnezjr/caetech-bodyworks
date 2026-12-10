import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,createHatchbackProject,readProject,serializeProject} from '../src/core/project.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import type {MeshData} from '../src/core/geometry.ts';
import {createSideWindows,parseSideWindows,editWindowCorner,windowOutlines} from '../src/core/side-windows.ts';
import {canvasPaths,moveCanvasPoints,moveCanvasHandle,densityProject} from '../src/core/canvas-edit.ts';
import type {CanvasTool} from '../src/core/canvas-edit.ts';
function area(m:MeshData,region?:number){
  let sum=0;
  for(let i=0;i<m.indices.length;i+=3){
    if(region!==undefined&&m.regions?.[i/3]!==region)continue;
    const [a,b,c]=Array.from(m.indices.subarray(i,i+3),id=>Array.from(m.positions.subarray(id*3,id*3+3))),ab=b.map((v,j)=>v-a[j]),ac=c.map((v,j)=>v-a[j]);
    sum+=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])/2;
  }return sum;
}
test('janelas particionam a superfície sem sobrepor chapa ou abrir bordas',()=>{
  for(const make of [createProject,createHatchbackProject])for(const band of ['greenhouse','lateral'] as const)for(const count of [1,2] as const){
    const original=make(),p={...original,sideWindows:{...createSideWindows(original),band,count,pillarB:100,recess:0,flatness:0}};
    const source=buildMesh(original,12),mesh=buildMesh(p,12);
    assert.deepEqual(validateMesh(mesh),[],`${make.name}/${band}/${count}`);
    assert.ok(Math.abs(area(source)-area(mesh))<.00001,'área preservada sem camada opaca duplicada');
    for(const region of [2,3,4])assert.ok(area(mesh,region)>0,`material ${region}`);
    assert.deepEqual(readProject(serializeProject(p)),p);
    const disabled=buildMesh({...p,sideWindows:{...p.sideWindows,enabled:false}},12);
    assert.deepEqual(disabled,source,'desativação restaura a malha original');
  }
});
test('coluna B maior reduz vidro e mantém materiais separados',()=>{
  const p=createProject();p.sideWindows=createSideWindows(p);
  const narrow=buildMesh(p),wide=buildMesh({...p,sideWindows:{...p.sideWindows,pillarB:200}});
  assert.ok(area(wide,4)<area(narrow,4));assert.ok(area(wide,3)>area(narrow,3));
  assert.deepEqual(validateMesh(wide),[]);
  assert.throws(()=>parseSideWindows({...p.sideWindows,opacity:2}));
  assert.throws(()=>parseSideWindows({...p.sideWindows,materials:[{targetSlotId:'SDK-guess'}]}),/SDK/);
});
test('faixa curta, colunas largas e carroceria sem arcos continuam fechadas',()=>{
  for(const bPosition of [.25,.75]){
    const p=createProject();p.wheelArches.enabled=false;
    p.sideWindows={...createSideWindows(p),bPosition,followCabin:false,start:.35,end:.5,pillarA:240,pillarB:200,pillarC:280,aRake:400,cRake:400,trimWidth:35,topInset:.25,bottomInset:.25};
    assert.deepEqual(validateMesh(buildMesh(p,12)),[]);
  }
});
test('rebaixo, planificação e vértices refinam só a área das janelas',()=>{
  const p=createProject();p.sideWindows={...createSideWindows(p),flatness:1,recess:12};
  const source=buildMesh({...p,sideWindows:{...p.sideWindows,flatness:0,recess:0}}),mesh=buildMesh(p);
  assert.deepEqual(validateMesh(mesh),[]);
  const glass=new Set<number>(),outside=new Set<number>(),key=(m:MeshData,id:number)=>[m.positions[id*3],m.positions[id*3+1],m.uv[id*2],m.uv[id*2+1]].join(':'),sourceAt=new Map(Array.from({length:source.positions.length/3},(_,id)=>[key(source,id),source.positions[id*3+2]]));
  for(let i=0;i<mesh.indices.length;i+=3)for(const id of mesh.indices.subarray(i,i+3))(mesh.regions?.[i/3]===4?glass:outside).add(id);
  for(const id of glass){const z=sourceAt.get(key(mesh,id));assert.notEqual(z,undefined,'coordenadas longitudinais/verticais e UVs preservadas');assert.ok(Math.abs(z!)-Math.abs(mesh.positions[id*3+2])>=.01199,'vidro deve ficar dentro da chapa');}
  const edited=editWindowCorner(p,p.sideWindows,0,0,[.025,-.03]);assert.notDeepEqual(windowOutlines(p,edited),windowOutlines(p,p.sideWindows));
  assert.deepEqual(validateMesh(buildMesh({...p,sideWindows:edited})),[]);
  assert.deepEqual(readProject(serializeProject({...p,sideWindows:edited})).sideWindows,edited);
  assert.doesNotThrow(()=>windowOutlines(p,editWindowCorner(p,edited,0,1,[.2,-.2])));
  const precise={...p,sideWindows:{...p.sideWindows,pillarB:180,flatness:.85,recess:8,corners:{'0':[[.04524763906463959,-.043062515258789125],[0,0],[0,0],[0,0]] as [number,number][]}}};
  assert.deepEqual(validateMesh(buildMesh(precise,12)),[],'arraste fino não pode deixar lascas inválidas na exportação');
});
test('loops de janela aceitam pontos, alças e subdivisão pelo mesmo editor do canvas',()=>{
  const p=createProject();p.sideWindows=createSideWindows(p);
  const tool:CanvasTool={layer:'micro',kind:'window',line:'roof-center',volume:'front',parameter:'roof',section:p.sections[0].id,character:''},paths=canvasPaths(p,tool);
  assert.equal(paths.length,2);assert.deepEqual(paths[0].point(0),paths[0].point(1));
  const moved=moveCanvasPoints(p,tool,[{path:0,knot:0}],[35,10,0]);assert.notDeepEqual(canvasPaths(moved,tool)[0].point(0),paths[0].point(0));
  const hooked=moveCanvasHandle(moved,tool,{path:0,knot:1},'incoming',[0,-15,0],true);assert.notDeepEqual(hooked.sideWindows?.contours,moved.sideWindows?.contours);
  assert.deepEqual(readProject(serializeProject(hooked)),hooked);
  for(const next of [hooked,densityProject(hooked,tool,1)]){
    const mesh=buildMesh(next,12);assert.deepEqual(validateMesh(mesh),[]);
    for(let i=0;i<mesh.indices.length;i+=3)if([2,4].includes(mesh.regions![i/3])){
      const [a,b,c]=Array.from(mesh.indices.subarray(i,i+3),id=>Array.from(mesh.positions.subarray(id*3,id*3+3))),normalZ=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      assert.ok(normalZ*Math.sign(a[2]+b[2]+c[2])>=-1e-10,'moldura e vidro não podem inverter faces');
    }
  }
});
