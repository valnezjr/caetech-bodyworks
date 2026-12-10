import test from 'node:test';
import assert from 'node:assert/strict';
import {autoSideWindows} from '../src/core/auto-windows.ts';
import {createProject,createHatchbackProject,serializeProject,readProject} from '../src/core/project.ts';
import {createBodyPreset,bodyPresets} from '../src/core/body-presets.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {moveCanvasPoints} from '../src/core/canvas-edit.ts';
import type {CanvasTool} from '../src/core/canvas-edit.ts';
test('ajuste automático adapta contornos e acabamento às bases de cabine sem ajustes manuais',()=>{
  const signatures=new Set<string>();
  for(const p of [createProject(),createHatchbackProject(),...bodyPresets.map(b=>createBodyPreset(b.id))]){
    const before=serializeProject(p);
    for(const count of [1,2] as const){
      const source={...p,sideWindows:{...autoSideWindows(p),count}},windows=autoSideWindows(source),next={...p,sideWindows:windows};
      assert.equal(windows.count,count);assert.equal(windows.flatness,1);assert.ok(windows.recess!<=5);assert.ok(windows.trimWidth<=10);
      assert.ok(Object.values(windows.contours!).every(curve=>curve.knots.length>=9&&curve.knots.length<=41));
      const mesh=buildMesh(next,12);assert.deepEqual(validateMesh(mesh),[],`${p.name}/${count}`);assert.equal(mesh.glassPlanes?.length,count*2);
      assert.deepEqual(readProject(serializeProject(next)),next);assert.deepEqual(autoSideWindows(source),windows);
      if(count===2)signatures.add(JSON.stringify(windows.contours));
    }
    assert.equal(serializeProject(p),before,'o ajuste não altera o body original');
  }assert.equal(signatures.size,bodyPresets.length+2,'as cabines não devem receber o mesmo desenho fixo');
});
test('reajuste preserva materiais e deixa os loops editáveis',()=>{
  const p=createProject();p.sideWindows={...autoSideWindows(p),opacity:.8,glassColor:'#334455',pillarFinish:'black'};
  const next={...p,sideWindows:autoSideWindows(p)};assert.equal(next.sideWindows.opacity,.8);assert.equal(next.sideWindows.glassColor,'#334455');assert.equal(next.sideWindows.pillarFinish,'black');
  const tool:CanvasTool={layer:'micro',kind:'window',volume:'front',parameter:'roof',line:'roof-center',section:p.sections[0].id,character:''};
  const edited=moveCanvasPoints(next,tool,[{path:0,knot:1}],[10,0,0]);assert.notDeepEqual(edited.sideWindows?.contours,next.sideWindows.contours);
  assert.deepEqual(autoSideWindows(edited),next.sideWindows,'um clique recupera o ajuste automático');
  const compact={...createProject(),length:6500,layout:{...p.layout,cabinStart:.5,cabinEnd:.6}},windows=autoSideWindows(compact);
  assert.equal(windows.count,1,'uma cabine curta recebe um único vidro lateral');assert.deepEqual(validateMesh(buildMesh({...compact,sideWindows:windows})),[]);
});
