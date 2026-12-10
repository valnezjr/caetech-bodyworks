import test from 'node:test';
import assert from 'node:assert/strict';
import {createBodyPreset,bodyPresets} from '../src/core/body-presets.ts';
import {buildMesh,validateMesh,wheelArchIssues} from '../src/core/geometry.ts';
import {surfacePoint} from '../src/core/surface-loops.ts';
import {canvasPaths} from '../src/core/canvas-edit.ts';
import {readProject,serializeProject} from '../src/core/project.ts';
test('supercarro tem proporções de motor central e extremidades distintas',()=>{
 const p=createBodyPreset('supercar');assert.ok(bodyPresets.some(b=>b.id==='supercar'));assert.equal(p.layout.enginePosition,'rear-mid');assert.ok(Math.max(...p.sections.map(s=>s.roof))<1250);assert.ok(Math.max(...p.sections.map(s=>s.width))>=2000);
 const hood=surfacePoint(p,[.215,0]),frontArch=surfacePoint(p,[.215,3]),rearArch=surfacePoint(p,[.805,3]);assert.ok(frontArch[1]-hood[1]>120);assert.ok(rearArch[1]>frontArch[1]);
 const paths=canvasPaths(p,{kind:'design',layer:'macro',line:'roof-edge',volume:'front',parameter:'roof',section:p.sections[0].id,character:''}),front=paths.find(q=>q.end==='front')!,rear=paths.find(q=>q.end==='rear')!;assert.ok(front.point(0)[0]-front.point(.5)[0]>(rear.point(.5)[0]-rear.point(0)[0])*1.5);
 assert.deepEqual(readProject(serializeProject(p)),p);assert.equal(p.surfaceLoops?.length,3);assert.equal(p.sideWindows?.enabled,false);
});
test('supercarro mantém vidro, vedação e caixas de roda numa malha fechada',()=>{
 const p=createBodyPreset('supercar'),before=serializeProject(p),mesh=buildMesh(p);assert.deepEqual(wheelArchIssues(p),[]);assert.deepEqual(validateMesh(mesh),[]);assert.ok(mesh.regions?.includes(4));assert.ok(mesh.regions?.includes(2));assert.equal(serializeProject(p),before);
});
