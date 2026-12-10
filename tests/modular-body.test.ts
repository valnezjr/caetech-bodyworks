import {moduleCatalog,addCatalogModule,moduleAttachment} from '../src/core/module-catalog.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createModularVolumeProject,createModularFrontProject} from '../src/core/modular-preset.ts';
import {extendBodyModule,moduleBounds,resizeBodyModule,duplicateBodyModule} from '../src/core/modular-body.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {serializeProject,readProject} from '../src/core/project.ts';
import * as H from '../src/core/history.ts';
test('módulo preserva bordas comuns, histórico e arquivo ao redimensionar',()=>{
 const p=createModularFrontProject(),body=p.modularBody!,before=serializeProject(p),bounds=moduleBounds(body,'nose');
 const changed=resizeBodyModule(body,'nose',0,bounds.size[0]*1.2);
 assert.equal(serializeProject(p),before);
 assert.ok(Math.abs(moduleBounds(changed,'nose').size[0]-bounds.size[0]*1.2)<1e-6);
 const shared=body.edges.find(e=>bounds.nodes.has(e.start)&&body.patches.some(p=>p.module==='channel'&&[p.u0,p.u1,p.v0,p.v1].includes(e.id)));
 assert.ok(shared);assert.equal(changed.edges.filter(e=>e.id===shared.id).length,1);
 const next={...p,modularBody:changed},roundtrip=readProject(serializeProject(next));
 assert.deepEqual(roundtrip.modularBody,changed);
 const history=H.change(H.history(p),next);assert.equal(serializeProject(H.undo(history).present),before);
 assert.deepEqual(H.redo(H.undo(history)).present.modularBody,changed);
 const mesh=buildMesh(roundtrip);assert.ok(mesh.positions.length>0);assert.ok(Array.from(mesh.positions).every(Number.isFinite));
 assert.throws(()=>resizeBodyModule(body,'nose',0,NaN));
});
test('duplicar cria autoria independente sem mover a original',()=>{
 const p=createModularFrontProject(),body=p.modularBody!,next=duplicateBodyModule(body,'fender'),copy=next.modules.at(-1)!;
 assert.equal(copy.connection,'separate');assert.equal(body.modules.length,3);
 const resized=resizeBodyModule(next,copy.id,1,500);
 assert.deepEqual(resized.nodes.filter(n=>body.nodes.some(old=>old.id===n.id)),body.nodes);
 assert.ok(buildMesh({...p,modularBody:resized}).parts?.length);
});

test('extensão encontra a borda livre e conecta sem posicionamento manual',()=>{
 const p=createModularFrontProject(),body=p.modularBody!,next=extendBodyModule(body,'nose');
 const module=next.modules.at(-1)!,b=moduleBounds(next,module.id);
 assert.equal(b.min[0],moduleBounds(body,'nose').max[0]);assert.equal(b.size[0],500);
 assert.ok(next.patches.some(p=>p.module===module.id&&body.patches.some(old=>old.u1===p.u0)));
 assert.throws(()=>extendBodyModule(next,'nose'),/borda traseira livre/);
 const again=extendBodyModule(next,module.id,700);assert.equal(moduleBounds(again,again.modules.at(-1)!.id).size[0],700);
 assert.deepEqual(readProject(serializeProject({...p,modularBody:again})).modularBody,again);
 assert.ok(Array.from(buildMesh({...p,modularBody:again}).positions).every(Number.isFinite));
});

test('catálogo conecta todas as formas e produz cascas fechadas no exemplo',()=>{
 for(const template of moduleCatalog){
  const p=createModularFrontProject(),id=template.slot==='side'?'fender':'nose',before=serializeProject(p);
  const body=addCatalogModule(p.modularBody!,id,template.id),module=body.modules.at(-1)!;
  assert.equal(module.connection,'joined');assert.deepEqual(module.offset,[0,0,0]);
  assert.equal(serializeProject(p),before);assert.deepEqual(readProject(serializeProject({...p,modularBody:body})).modularBody,body);
  const mesh=buildMesh({...p,modularBody:body});assert.deepEqual(validateMesh(mesh),[],template.id);
  assert.equal(mesh.faceModules!.length,mesh.indices.length/3);
  assert.ok(mesh.faceModules!.includes(module.id));
  assert.equal(moduleAttachment(body,id,template.slot).edges.length,0);
 }
});

test('base neutra admite todas as formas do catálogo',()=>{
 for(const template of moduleCatalog){const p=createModularVolumeProject();p.modularBody=addCatalogModule(p.modularBody!,'base',template.id);assert.deepEqual(validateMesh(buildMesh(p)),[],template.id);}
});
