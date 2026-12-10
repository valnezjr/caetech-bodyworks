const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
// Parser da toolchain Vite. Câmera projeta amostras prontas; superfície pertence
// ao cache de autoria ou aos gestos, nunca ao render React nem a outro listener.
for(const file of ['SurfaceOverlay.tsx','CanvasOverlay.tsx'])test(`${file}: render e câmera não avaliam a superfície`,async()=>{
 const {parseSync}=await import('rolldown/utils'),text=fs.readFileSync(new URL(`../src/ui/${file}`,`file://${__filename}`),'utf8'),{program,errors}=parseSync(file,text),violations=[];assert.equal(errors.length,0);
 const heavy=new Set(['surfacePoint','surfaceLoopCurve','loopPolygon','evaluateBezier','canvasPaths','canvasPlanes','canvasHandlePoint','point','gain','surfaceHit']);
 const name=node=>node?.type==='Identifier'?node.name:node?.type==='MemberExpression'?node.property.name:'';
 const allowed=parents=>parents.some(node=>node.type==='CallExpression'&&['useOverlayGeometry','useMemo','useEffect'].includes(name(node.callee))||node.type==='FunctionDeclaration'&&['start','apply','applyGeometry'].includes(node.id?.name));
 function visit(node,parents=[]){if(node.type==='CallExpression'){
  const callee=name(node.callee);if(heavy.has(callee)&&!allowed(parents))violations.push(`${file}:${text.slice(0,node.start).split('\n').length}: ${callee} fora do cache/gesto`);
  if(callee==='addEventListener'&&node.arguments[0]?.value==='change'&&text.slice(node.callee.start,node.callee.end).includes('controls'))violations.push(`${file}: listener de câmera duplicado`);
 }for(const value of Object.values(node))for(const child of Array.isArray(value)?value:[value])if(child&&typeof child==='object'&&typeof child.type==='string')visit(child,[...parents,node]);}visit(program);assert.deepEqual(violations,[]);
});
