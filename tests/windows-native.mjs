import {_electron as electron,expect} from '@playwright/test';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(path.join(tmpdir(),'bodyworks-windows-native-'));let app;
function accessor(bytes,json,id){
 const a=json.accessors[id],view=json.bufferViews[a.bufferView],size=a.componentType===5126||a.componentType===5125?4:a.componentType===5123?2:1,n=a.type==='VEC3'?3:a.type==='VEC2'?2:1,stride=view.byteStride??size*n,offset=28+bytes.readUInt32LE(12)+(view.byteOffset??0)+(a.byteOffset??0);
 return i=>Array.from({length:n},(_,j)=>a.componentType===5126?bytes.readFloatLE(offset+i*stride+j*size):size===4?bytes.readUInt32LE(offset+i*stride+j*size):size===2?bytes.readUInt16LE(offset+i*stride+j*size):bytes.readUInt8(offset+i*stride+j));
}
try{
 app=await electron.launch({args:['.','--ozone-platform=headless','--headless',`--user-data-dir=${path.join(dir,'profile')}`],env:{...process.env,DISPLAY:'',WAYLAND_DISPLAY:''},timeout:30000});
 const page=await app.firstWindow(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1600,1080));
 const button=name=>page.getByRole('button',{name,exact:true}),tab=name=>page.getByRole('tab',{name,exact:true});
 await page.locator('canvas').waitFor();await tab('Micro').click();await tab('Vidros e painéis').click();await page.getByText('Janelas laterais paramétricas anteriores',{exact:true}).click();await button('Gerar janelas laterais').click();
 assert.equal(await page.locator('.inspector input[type=range]:visible').count(),0,'o painel começa compacto');
 const ready=async()=>{try{await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Exportar GLB')&&!b.disabled));}catch(e){await mkdir('test-results',{recursive:true});await writeFile('test-results/windows-failure.caebody',await page.evaluate(()=>localStorage.getItem('bodyworks-recovery-v1')));throw new Error(await page.locator('.geometry-report').textContent());}};
 const exported=async(name)=>{await ready();const file=path.join(dir,`${name}.glb`);await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},file);await button('Exportar GLB ↗').click();await expect(page.getByRole('status').filter({hasText:'Processando operação…'})).toBeVisible();await page.getByRole('status').filter({hasText:'GLB exportado'}).waitFor();try{await expect.poll(async()=>readFile(file).then(b=>b.length).catch(()=>0),{timeout:20000}).toBeGreaterThan(20);}catch(e){throw new Error(name+': '+JSON.stringify(await page.getByRole('alert').allTextContents())+'; projeto='+await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).sideWindows)));}const bytes=await readFile(file);return {bytes,json:JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString())};};
 const before=await exported('before');assert.ok(before.json.materials.some(m=>m.name==='Windows'));
 const fitted=await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1'))),split=fitted.layout.cabinStart+(fitted.layout.cabinEnd-fitted.layout.cabinStart)*fitted.sideWindows.bPosition;
 const glassMaterial=before.json.materials.findIndex(m=>m.name==='Windows'),groups=new Map();
 for(const mesh of before.json.meshes)for(const primitive of mesh.primitives)if(primitive.material===glassMaterial){
   const ids=accessor(before.bytes,before.json,primitive.indices),normals=accessor(before.bytes,before.json,primitive.attributes.NORMAL),uv=accessor(before.bytes,before.json,primitive.attributes.TEXCOORD_0);
   for(let i=0;i<before.json.accessors[primitive.indices].count;i++){const id=ids(i)[0],q=uv(id),key=`${q[0]<split}:${q[1]<.5}`,normal=normals(id),reference=groups.get(key);if(reference)assert.ok(normal.reduce((sum,v,j)=>sum+v*reference[j],0)>.99999,'vidro plano precisa de normais constantes, sem influência do plástico');else groups.set(key,normal);}
 }assert.equal(groups.size,4);
 await page.getByText('Geração e colunas',{exact:true}).click();await button('Restaurar contornos das janelas').click();const restored=await exported('restored');await page.getByText('Dimensões da geração',{exact:true}).click();
 const width=page.getByRole('spinbutton',{name:'Largura da coluna B: valor',exact:true});await width.fill('180');await width.press('Enter');
 const after=await exported('after');assert.notDeepEqual(after.bytes,restored.bytes,'coluna precisa alterar a malha');
 await page.getByText('Geração e colunas',{exact:true}).click();await page.getByText('Materiais',{exact:true}).click();
 const opacity=page.getByRole('spinbutton',{name:'Opacidade do vidro: valor',exact:true});await opacity.fill('80');await opacity.press('Enter');const tinted=await exported('tinted');
 assert.ok(Math.abs(tinted.json.materials.find(m=>m.name==='Windows').pbrMetallicRoughness.baseColorFactor[3]-.8)<1e-6);
 await page.getByText('Materiais',{exact:true}).click();
 await page.getByTestId('canvas-point-0-0').click();const nodeAxis=await page.getByTestId('canvas-axis-0').boundingBox();
 await page.mouse.move(nodeAxis.x+nodeAxis.width/2,nodeAxis.y+nodeAxis.height/2);await page.mouse.down();await page.mouse.move(nodeAxis.x+nodeAxis.width/2+10,nodeAxis.y+nodeAxis.height/2,{steps:4});await page.mouse.up();
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')));assert.ok(state.sideWindows.contours['0']);
 await page.getByTestId('canvas-point-0-1').dblclick();const hook=await page.getByTestId('canvas-handle-0-1-incoming').boundingBox();
 await page.keyboard.down('Alt');await page.mouse.move(hook.x+hook.width/2,hook.y+hook.height/2);await page.mouse.down();await page.mouse.move(hook.x+hook.width/2,hook.y+hook.height/2+10,{steps:4});await page.mouse.up();await page.keyboard.up('Alt');
 const curved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')));assert.notDeepEqual(curved.sideWindows.contours,state.sideWindows.contours,'alça precisa alterar o desenho');
 await button('Desfazer').click();assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).sideWindows.contours),state.sideWindows.contours);await button('Refazer').click();
 const refined=await exported('refined');assert.notDeepEqual(refined.bytes,tinted.bytes,'vértice precisa alterar o contorno');
 await mkdir('test-results',{recursive:true});await button('3D').click();await page.screenshot({path:'test-results/windows-native.png'});await button('Edição visual ligada').click();await page.locator('canvas').hover();await page.mouse.wheel(0,-250);await page.waitForTimeout(200);await page.screenshot({path:'test-results/windows-finish.png'});await button('Edição visual desligada').click();
 await tab('Macro').click();await tab('Silhueta e cabine').click();await button('Lateral').click();await page.getByTestId('canvas-point-1-2').click();
 const axis=await page.getByTestId('canvas-axis-0').boundingBox();await page.mouse.move(axis.x+axis.width/2,axis.y+axis.height/2);await page.mouse.down();await page.mouse.move(axis.x+axis.width/2-20,axis.y+axis.height/2,{steps:4});await page.mouse.up();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).endSilhouette?.front?.knots[2].value[0]??0)).not.toBe(0);
 await page.getByRole('slider',{name:'Integração dianteira',exact:true}).press('End');
 await tab('Meso').click();await tab('Linhas de design').click();await page.getByRole('tab',{name:/Relevos e rebaixos/}).click();
 await button('+ Nova Character Line').click();await button('+ Nova Character Line').click();const lines=await page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).characterLines);
 await page.getByRole('combobox',{name:'Linha principal do Flow',exact:true}).selectOption(lines[0].id);await page.getByRole('combobox',{name:'Relação do Flow',exact:true}).selectOption('converge');
 const flowing=await exported('flowing');assert.notDeepEqual(flowing.bytes,refined.bytes);assert.deepEqual(errors,[]);
 await app.evaluate(({dialog})=>{dialog.showMessageBox=async()=>({response:1});});await button('Novo').click();const clean=await exported('clean');
 await button('Refinar carroceria').click();await expect(page.getByRole('status').filter({hasText:'Refinando carroceria…'})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bodyworks-recovery-v1')).refinement?.version),{timeout:30000}).toBe(1);
 const processed=await exported('processed');assert.notDeepEqual(processed.bytes,clean.bytes);assert.deepEqual(errors,[]);
 console.log('Electron: loops Bézier, histórico, GLB, silhueta/Flow e botão Refinar com efeito real passaram.');
}finally{if(app){await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}await rm(dir,{recursive:true,force:true});}
