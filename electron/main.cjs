const { app, BrowserWindow, dialog, ipcMain, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { atomicWrite, readLimited } = require('./files.cjs');
const { findBlender, probe, exportBundle, validatePayload } = require('./bridge.cjs');
const fs = require('node:fs/promises');

const entry = path.join(__dirname, '../dist/index.html');
const dev = process.env.BODYWORKS_DEV === '1';
const preview = process.argv.includes('--preview');
const devURL = 'http://127.0.0.1:5173';
let win;
let blenderStatus,bridgeJob=null;
let quitAfterJob=false;
const filename = value => typeof value === 'string' ? value.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0,80) || 'Carroceria' : 'Carroceria';
function authorized(event) {
  const url = event.senderFrame?.url;
  if (event.sender !== win?.webContents || event.senderFrame !== win.webContents.mainFrame ||
    (dev ? url !== `${devURL}/` : url !== pathToFileURL(entry).href)) throw new Error('Origem de IPC não autorizada.');
}
function handle(channel, fn) {
  ipcMain.handle(channel, async (event, ...args) => { authorized(event); return fn(...args); });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1480, height: 940, minWidth: 1024, minHeight: 720,
    title: 'Caetech Bodyworks', backgroundColor: '#18181b',
    webPreferences: { ...(preview?{partition:'bodyworks-preview'}:{}), preload: path.join(__dirname,'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback) => callback(false));
  win.webContents.on('will-prevent-unload', event => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Fechar projeto?', message: 'Há alterações sem salvar em arquivo.',
      detail: 'Uma cópia de recuperação local será mantida.', buttons: ['Continuar editando','Fechar'], defaultId: 0, cancelId: 0,
    });
    if (choice === 1) event.preventDefault();
  });
  const preferences=path.join(app.getPath('userData'),'blender.json');
  async function status() {
    if(!blenderStatus) {
      const saved=await fs.readFile(preferences,'utf8').then(JSON.parse).catch(()=>({}));
      blenderStatus=await findBlender(typeof saved.path==='string'?saved.path:null);
    }
    return blenderStatus;
  }
  handle('blender:status',status);
  handle('blender:choose',async()=>{
    if(bridgeJob) throw new Error('Aguarde a conversão em andamento.');
    const result=await dialog.showOpenDialog(win,{title:'Selecionar executável do Blender',properties:['openFile']});
    if(result.canceled) return status();
    const candidate=await probe(result.filePaths[0]);
    await atomicWrite(preferences,JSON.stringify({version:1,path:candidate.path}));
    blenderStatus=candidate;return candidate;
  });
  handle('blender:cancel',()=>{bridgeJob?.abort();return true;});
  handle('blender:export',async(bytes,text)=>{
    if(bridgeJob) throw new Error('Já existe uma conversão em andamento.');
    validatePayload(bytes,text);
    bridgeJob=new AbortController();
    try {
      const selected=await status();
      if(!selected.available) throw new Error('Selecione uma instalação do Blender.');
      const result=await dialog.showOpenDialog(win,{title:'Escolher pasta para o pacote 3D',properties:['openDirectory','createDirectory']});
      if(result.canceled) return {ok:false,canceled:true,logs:''};
      return await exportBundle({executable:selected.path,parent:result.filePaths[0],bytes,projectText:text,signal:bridgeJob.signal,
        onLog:log=>{if(!win.isDestroyed())win.webContents.send('blender:progress',log);}});
    } finally {bridgeJob=null;if(quitAfterJob)app.quit();}
  });
  handle('project:discard', async () => (await dialog.showMessageBox(win, {
    type: 'question', message: 'Descartar as alterações sem salvar?',
    buttons: ['Continuar editando','Descartar'], defaultId: 0, cancelId: 0,
  })).response === 1);
  handle('project:open', async () => {
    const result = await dialog.showOpenDialog(win,{ properties: ['openFile'], filters: [{name:'Projeto Bodyworks', extensions:['caebody']}] });
    if (result.canceled) return null;
    return { name: path.basename(result.filePaths[0]), text: await readLimited(result.filePaths[0]) };
  });
  handle('project:save', async (name, text) => {
    if (typeof text !== 'string' || Buffer.byteLength(text) > 1_000_000) throw new Error('Conteúdo de projeto inválido.');
    const data = JSON.parse(text);
    if (data.format !== 'caetech-bodyworks' || ![1,2,3].includes(data.version)) throw new Error('Formato inválido.');
    const result = await dialog.showSaveDialog(win,{ defaultPath: filename(name)+'.caebody', filters: [{name:'Projeto Bodyworks', extensions:['caebody']}] });
    if (result.canceled || !result.filePath) return false;
    await atomicWrite(result.filePath,text); return true;
  });
  handle('mesh:save', async (name, data) => {
    if (!(data instanceof Uint8Array) || data.byteLength < 12 || data.byteLength > 20_000_000 || Buffer.from(data).toString('ascii',0,4) !== 'glTF')
      throw new Error('Malha GLB inválida.');
    const result = await dialog.showSaveDialog(win,{ defaultPath: filename(name)+'.glb', filters: [{name:'Malha glTF binária', extensions:['glb']}] });
    if (result.canceled || !result.filePath) return false;
    await atomicWrite(result.filePath,data); return true;
  });
  if (dev) win.loadURL(devURL); else win.loadFile(entry);
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit',event=>{if(bridgeJob){event.preventDefault();quitAfterJob=true;bridgeJob.abort();}});
