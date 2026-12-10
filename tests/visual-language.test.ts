import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,createHatchbackProject,parseProject,readProject,serializeProject} from '../src/core/project.ts';
import {createLMHProject} from '../src/core/lmh-preset.ts';
import {changeStyle,resolveStyle,stylePresets,defaultCutRadii} from '../src/core/visual-language.ts';
import {scopedFairProject} from '../src/core/scoped-fairing.ts';
import {buildMesh,validateMesh} from '../src/core/geometry.ts';
import {emptyCurve} from '../src/core/bezier.ts';
import {createSurfaceLoop} from '../src/core/surface-loops.ts';
import * as History from '../src/core/history.ts';
test('linguagem visual é opcional, validada e reversível no arquivo e histórico',()=>{
 const p=createProject(),q=changeStyle(p,[{kind:'global'}],stylePresets.organic.settings);assert.equal(readProject(serializeProject(p)).visualLanguage,undefined);assert.deepEqual(readProject(serializeProject(q)),q);assert.equal(p.visualLanguage,undefined);
 const h=History.change(History.history(p),q);assert.deepEqual(History.undo(h).present,p);assert.deepEqual(History.redo(History.undo(h)).present,q);
 assert.throws(()=>parseProject({...q,visualLanguage:{...q.visualLanguage,lines:{shoulder:{tension:2}}}}));assert.throws(()=>parseProject({...q,refineLocks:{lines:['bad'],points:{}}}));
});
test('herança por propriedade: global, região, linha e junção; remover local volta a herdar',()=>{
 let p=changeStyle(createProject(),[{kind:'global'}],stylePresets.organic.settings);p=changeStyle(p,[{kind:'region',region:'front'}],{tension:.2});p=changeStyle(p,[{kind:'line',line:'shoulder'}],{crease:.8});p=changeStyle(p,[{kind:'junction',end:'front',line:'shoulder'}],{tension:.6});
 assert.equal(resolveStyle(p,'shoulder',0,'front')!.tension,.6);assert.equal(resolveStyle(p,'shoulder',.1)!.tension,.2);assert.equal(resolveStyle(p,'shoulder',.1)!.crease,.8);assert.equal(resolveStyle(p,'widest',.1)!.crease,stylePresets.organic.settings.crease);
 p=changeStyle(p,[{kind:'line',line:'shoulder'}],null);assert.equal(resolveStyle(p,'shoulder',.1)!.crease,stylePresets.organic.settings.crease);p=changeStyle(p,[{kind:'global'}],null);assert.equal(resolveStyle(p,'shoulder',.7),undefined);assert.equal(resolveStyle(p,'shoulder',.1)!.tension,.2);
});
test('aplicar raio a múltiplos recortes preserva largura, profundidade e pontos',()=>{
 const p=createProject();p.surfaceLoops=[createSurfaceLoop([[.3,1],[.4,1],[.4,1.8],[.3,1.8]],'window','Vidro','glass'),createSurfaceLoop([[.5,1],[.6,1],[.6,1.8],[.5,1.8]],'panel','Painel','panel')];const q=changeStyle(p,p.surfaceLoops.map(l=>({kind:'cut',id:l.id})),{cornerRadius:28});
 for(let i=0;i<2;i++){assert.deepEqual(q.surfaceLoops![i].contour,p.surfaceLoops[i].contour);assert.equal(q.surfaceLoops![i].width,p.surfaceLoops[i].width);assert.equal(q.surfaceLoops![i].depth,p.surfaceLoops[i].depth);assert.ok(q.surfaceLoops![i].cornerRadii!.every(r=>r===28));}assert.equal(q.visualLanguage,undefined);
});
for(const base of [createProject,createHatchbackProject,createLMHProject])for(const [name,preset]of Object.entries(stylePresets))test(`linguagem ${base.name}/${name} gera malha válida`,()=>{
 const p=base(),q=changeStyle(p,[{kind:'global'}],preset.settings);assert.deepEqual(validateMesh(buildMesh(q)),[]);assert.deepEqual(q.sections,p.sections);
});
test('refino local respeita nós protegidos, escopo e limite de deslocamento',()=>{
 const p=createProject();p.wheelArches.enabled=false;p.designBezier={shoulder:emptyCurve([0,.2,.4,.6,.8,1]),widest:emptyCurve([0,.2,.4,.6,.8,1])};p.designBezier.shoulder!.knots[2].incoming=[35,0];p.designBezier.shoulder!.knots[2].outgoing=[-20,0];p.designBezier.shoulder!.knots[3].incoming=[20,0];p.designBezier.shoulder!.knots[3].outgoing=[-35,0];p.refineLocks={lines:['widest'],points:{'design-shoulder':[.4]}};
 const before=serializeProject(p),result=scopedFairProject(p,{targets:[{kind:'line',line:'shoulder'}],strength:.7,maxDisplacement:20,movePoints:false,protectCreases:false});assert.ok(result.changed);assert.ok(result.maxDisplacement<=20+1e-6);assert.deepEqual(result.project.designBezier!.widest,p.designBezier.widest);assert.deepEqual(result.project.designBezier!.shoulder!.knots[2],p.designBezier.shoulder!.knots[2]);assert.deepEqual(result.project.sections,p.sections);assert.equal(serializeProject(p),before);assert.deepEqual(validateMesh(result.mesh),[]);
 for(let i=0;i<p.designBezier.shoulder!.knots.length;i++)assert.deepEqual(result.project.designBezier!.shoulder!.knots[i].value,p.designBezier.shoulder!.knots[i].value);
});

test('raio padrão de linguagem só é consultado ao criar e herda por região',()=>{
 let p=changeStyle(createProject(),[{kind:'global'}],stylePresets.organic.settings);p=changeStyle(p,[{kind:'region',region:'front'}],{cornerRadius:22});const loop=createSurfaceLoop([[.05,0],[.05,.7],[.15,.7],[.15,0]],'panel','Capô','hood',false,true);assert.ok(defaultCutRadii(p,loop).every(r=>r===22));assert.ok(loop.cornerRadii!.every(r=>r===12));
});

test('vincos herdados do padrão global ficam protegidos no refino',()=>{
 const p=changeStyle(createProject(),[{kind:'global'}],stylePresets.blocky.settings);p.wheelArches.enabled=false;p.designBezier={shoulder:emptyCurve([0,.2,.4,.6,.8,1])};p.designBezier.shoulder!.knots[3].incoming=[15,0];p.designBezier.shoulder!.knots[3].outgoing=[-15,0];
 const r=scopedFairProject(p,{targets:[{kind:'line',line:'shoulder'}],strength:.7,maxDisplacement:20,movePoints:false,protectCreases:true});assert.equal(r.changed,false);assert.deepEqual(r.project,p);
});
