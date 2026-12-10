import {canonicalUV} from '../core/surface-cuts.ts';
import {createBodyMaterials,configureWindowMaterials} from './window-materials.ts';
import {exportGeometry} from './geometry-job.ts';
import {pointInPolygon} from '../core/polygon.ts';
import {windowMaterialRegions,sideWindowRegions} from '../core/side-windows.ts';
import {endLinePoint} from '../core/end-caps.ts';
import { characterPoint, guidePoint } from '../core/canvas-edit.ts';
import * as THREE from 'three';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {withGeometryCache} from '../core/geometry-cache.ts';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bodyShapeKey,deformBodyPoint, sampleSection, sectionPoints, sectionProfile } from '../core/geometry.ts';
import type { MeshData } from '../core/geometry.ts';
import type { Project, ProfilePointId } from '../core/project.ts';
import {axlePositions} from '../core/project.ts';
import {planeAxes} from '../core/canvas-planes.ts';
import type {CanvasPlane} from '../core/canvas-planes.ts';
import { controlAnchor, controlLabels } from '../core/visual-edit.ts';
import type { VisualControl } from '../core/visual-edit.ts';

export type View = 'perspective' | 'side' | 'top' | 'front';
export type MaterialMode = 'clay' | 'reflection' | 'wireframe';
export interface EditMarker { id:string; sectionId:string; kind:VisualControl; label:string; value:number; unit:'mm'|'%'; x:number; y:number }
export function bufferGeometry(data: MeshData,curvedGlass=false,picking=true) {
  const geometry = new THREE.BufferGeometry();
  const positions:number[]=[],uv:number[]=[],vertices=new Map<string,number>();
  const vertex=(id:number,region:number)=>{
    const family=region===3?0:region,key=`${family}:${id}`;let next=vertices.get(key);
    if(next===undefined){next=positions.length/3;positions.push(...data.positions.subarray(id*3,id*3+3));uv.push(...data.uv.subarray(id*2,id*2+2));vertices.set(key,next);}return next;
  };
  if(data.regions) {
    const ordered=new Uint32Array(data.indices.length),faceModules:string[]=[];let cursor=0;
    for(const region of [0,1,2,3,4]) {
      const start=cursor;
      for(let i=0;i<data.regions.length;i++) if(data.regions[i]===region) {
        if(data.faceModules)faceModules.push(data.faceModules[i]);
        ordered.set(Array.from(data.indices.subarray(i*3,i*3+3),id=>vertex(id,region)),cursor);cursor+=3;
      }
      if(cursor>start) geometry.addGroup(start,cursor-start,region);
    }
    geometry.setIndex(new THREE.BufferAttribute(ordered,1));
    if(data.faceModules&&picking)geometry.userData.faceModules=faceModules;
  } else { geometry.setIndex(new THREE.BufferAttribute(data.indices,1)); geometry.addGroup(0,data.indices.length,0); }
  geometry.setAttribute('position',new THREE.BufferAttribute(data.regions?new Float32Array(positions):data.positions,3));
  geometry.setAttribute('uv',new THREE.BufferAttribute(data.regions?new Float32Array(uv):data.uv,2));
  geometry.computeVertexNormals();
  if(data.bodyNormals){
    const normals=geometry.getAttribute('normal');
    for(const [key,id] of vertices)if(key.startsWith('0:')||curvedGlass&&key.startsWith('4:')){
      const source=Number(key.slice(2)),n=new THREE.Vector3().fromArray(data.bodyNormals,source*3);
      if(n.lengthSq()>0)normals.setXYZ(id,...n.normalize().toArray());
    }
  }
  if(data.glassPlanes?.length){
    const normals=geometry.getAttribute('normal');
    for(const [key,id] of vertices)if(key.startsWith('4:')){
      const q:[number,number]=[uv[id*2],uv[id*2+1]],plane=data.glassPlanes.find(p=>pointInPolygon(q,p.polygon))??data.glassPlanes.find(p=>q[0]>=Math.min(...p.polygon.map(v=>v[0]))-1e-6&&q[0]<=Math.max(...p.polygon.map(v=>v[0]))+1e-6&&q[1]>=Math.min(...p.polygon.map(v=>v[1]))-1e-6&&q[1]<=Math.max(...p.polygon.map(v=>v[1]))+1e-6);
      if(plane)normals.setXYZ(id,...plane.normal);
    }
  }
  geometry.computeBoundingSphere();
  return geometry;
}

export async function exportGLB(project: Project): Promise<ArrayBuffer> {
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  const data = await exportGeometry(project);
  const geometry=bufferGeometry(data,(project.sideWindows?.flatness===0||!!project.surfaceLoops?.some(l=>l.enabled&&l.kind==='window')),false),materials=createBodyMaterials(project);
  const body=new THREE.Mesh(geometry,materials);
  body.name='Body';
  for(const part of data.parts??[]){const piece=new THREE.Mesh(bufferGeometry(part.mesh,(project.sideWindows?.flatness===0||!!project.surfaceLoops?.some(l=>l.enabled&&l.kind==='window')),false),materials);piece.name=part.id;piece.userData={name:part.name,separatePart:true};body.add(piece);}
  body.userData={ generator:'Caetech Bodyworks 0.8', sdkValidated:false, units:'meters', sourceUnits:'mm', axes:project.axes, ...(project.sideWindows?.enabled?{windowMode:'integrated',materialRegions:windowMaterialRegions,windowRegions:sideWindowRegions(project,data.ringSize).map(region=>({regionId:region.id,semanticSlotId:region.material===4?'Windows':region.material===2?'Window_Trim':'Window_Pillar',targetSlotId:null}))}:{}) };
  try {
    const result=await new GLTFExporter().parseAsync(body,{binary:true});
    if (!(result instanceof ArrayBuffer)) throw new Error('Falha ao gerar GLB.');
    return result;
  } finally { body.traverse(object=>{if(object instanceof THREE.Mesh)object.geometry.dispose();}); materials.forEach(m=>m.dispose()); }
}

function disposeGroup(group: THREE.Group) {
  group.traverse(object=>{
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      object.geometry.dispose();
      for (const material of Array.isArray(object.material)?object.material:[object.material]) material.dispose();
    }
  });
  group.clear();
}

export class BodyScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  perspective=new THREE.PerspectiveCamera(38,1,.01,100);
  ortho=new THREE.OrthographicCamera(-4,4,3,-3,.01,100);
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera=this.perspective;
  controls: OrbitControls;
  surface=new THREE.MeshStandardMaterial({color:0x889ba9,roughness:.72,metalness:.12,envMapIntensity:.65});
  cavity=new THREE.MeshStandardMaterial({color:0x303842,roughness:.96,metalness:0,envMapIntensity:.3});
  windowTrim=new THREE.MeshStandardMaterial();
  windowPillar=new THREE.MeshStandardMaterial();
  windowGlass=new THREE.MeshStandardMaterial();
  body=new THREE.Mesh(new THREE.BufferGeometry(),[this.surface,this.cavity,this.windowTrim,this.windowPillar,this.windowGlass]);
  modulePreview=new THREE.Group();
  fenders=new THREE.Group();
  sections=new THREE.Group();
  wheels=new THREE.Group();
  guides=new THREE.Group();
  grid=new THREE.GridHelper(20,40,0x444b52,0x2a3036);
  resize: ResizeObserver;
  environment: THREE.WebGLRenderTarget;
  view: View='perspective';
  length=4.4;
  showSections=true;
  selected='';
  onSelect: (id: string)=>void;
  onModuleSelect: (id:string)=>void=()=>{};
  pointerStart: [number,number] | null=null;
  disposed=false;
  lastMesh: MeshData | null=null;
  private sectionsProject:string|null=null;
  private guidesProject:string|null=null;
  private wheelsProject:Project|null=null;
  private guideSamples=0;
  private selectedProject:string|null=null;
  private selectedId='';
  private sizeX=0;
  private sizeY=0;
  private frame=0;
  selectedSection=new Line2(new LineGeometry(),new LineMaterial({color:0x8be5ff,linewidth:3.5,depthTest:false,transparent:true,opacity:1}));
  selectedSectionPoints=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xecfbff,size:6,sizeAttenuation:false,depthTest:false}));
  project:Project|null=null;
  editing=true;
  silhouette=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x83d7ff,depthTest:false}));
  onMarkers:(markers:EditMarker[])=>void;

  constructor(public host: HTMLElement, onSelect: (id:string)=>void, onMarkers:(markers:EditMarker[])=>void=()=>{},onCameraInteraction:()=>void=()=>{}) {
    this.onSelect=onSelect;
    this.onMarkers=onMarkers;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.setClearColor(0x181c21);
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=.95;
    this.renderer.domElement.setAttribute('aria-label','Carroceria 3D. Arraste para orbitar, botão direito para mover e rolagem para aproximar.');
    this.renderer.domElement.setAttribute('role','img');
    host.appendChild(this.renderer.domElement);
    const pmrem=new THREE.PMREMGenerator(this.renderer), room=new RoomEnvironment();
    this.environment=pmrem.fromScene(room,.04);
    this.scene.environment=this.environment.texture;
    room.dispose(); pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight(0xe4efff,0x34302c,1.1));
    const key=new THREE.DirectionalLight(0xffffff,2.0); key.position.set(-3,6,4); this.scene.add(key);
    this.silhouette.renderOrder=3;
    this.selectedSection.renderOrder=6;this.selectedSectionPoints.renderOrder=7;
    this.scene.add(this.body,this.fenders,this.sections,this.guides,this.wheels,this.grid,this.silhouette,this.selectedSection,this.selectedSectionPoints);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.target.set(0,.7,0);
    this.controls.enableDamping=false;
    this.controls.minDistance=2; this.controls.maxDistance=20;
    this.controls.addEventListener('change',this.render);
    this.controls.addEventListener('start',()=>{this.beginNavigation();onCameraInteraction();});
    this.controls.addEventListener('end',this.endNavigation);
    this.setView('perspective');
    this.resize=new ResizeObserver(()=>this.layout()); this.resize.observe(host);
    this.renderer.domElement.addEventListener('pointerdown',this.down);
    this.renderer.domElement.addEventListener('pointerup',this.up);
    this.layout();
  }
  fitModel(){
    const box=new THREE.Box3().setFromObject(this.body);box.expandByObject(this.fenders);
    if(box.isEmpty())return;
    const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const direction=this.camera.position.clone().sub(this.controls.target).normalize();
    const radius=size.length()/2,aspect=this.host.clientWidth/Math.max(1,this.host.clientHeight);
    const distance=radius/Math.sin(THREE.MathUtils.degToRad(19))*1.2/Math.min(1,aspect);
    this.camera.position.copy(center).addScaledVector(direction,distance);this.controls.target.copy(center);
    this.length=Math.max(size.x,size.y,size.z);this.layout();
    if(this.camera instanceof THREE.OrthographicCamera){const projected=this.view==='front'?size.z:size.x;this.camera.zoom=Math.min((this.camera.right-this.camera.left)/Math.max(.1,projected),(this.camera.top-this.camera.bottom)/Math.max(.1,this.view==='top'?size.z:size.y))*.8;this.camera.updateProjectionMatrix();}
    this.controls.update();this.render();
  }
  setModulePreview(mesh:MeshData|null){
    disposeGroup(this.modulePreview);this.scene.remove(this.modulePreview);
    if(mesh){const material=new THREE.MeshBasicMaterial({color:0x83d7ff,transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide});this.modulePreview.add(new THREE.Mesh(bufferGeometry(mesh),material));this.scene.add(this.modulePreview);}
    this.render();
  }
  surfaceHit(clientX:number,clientY:number):[number,number]|null{
    const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1),this.camera);
    const hit=ray.intersectObjects([this.body,...this.fenders.children.filter(part=>part.name.startsWith('panel-'))],false)[0];
    if(!hit?.face||!this.lastMesh||hit.face.materialIndex===1||hit.face.materialIndex===2)return null;
    const geometry=(hit.object as THREE.Mesh).geometry,position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),ids=[hit.face.a,hit.face.b,hit.face.c],vertices=ids.map(id=>new THREE.Vector3().fromBufferAttribute(position,id)),bary=new THREE.Vector3();
    if(!new THREE.Triangle(vertices[0],vertices[1],vertices[2]).getBarycoord(hit.object.worldToLocal(hit.point.clone()),bary))return null;
    const weights=bary.toArray(),vs=ids.map(id=>uv.getY(id)),wrap=Math.max(...vs)-Math.min(...vs)>.5;
    const u=ids.reduce((sum,id,i)=>sum+uv.getX(id)*weights[i],0),v=vs.reduce((sum,value,i)=>sum+(wrap&&value<.5?value+1:value)*weights[i],0)%1;
    const q=canonicalUV(u,v,this.lastMesh.ringSize);
    return q[0]>.003&&q[0]<.997&&Math.abs(q[1])<4.8?q:null;
  }
  down=(e:PointerEvent)=>{ if(e.button===0) this.pointerStart=[e.clientX,e.clientY]; };
  up=(e:PointerEvent)=>{
    if (!this.pointerStart || Math.hypot(e.clientX-this.pointerStart[0],e.clientY-this.pointerStart[1])>5 ) return;
    this.pointerStart=null;
    const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
    if(this.project?.modularBody){
      ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),this.camera);
      const hit=ray.intersectObjects([this.body,...this.fenders.children],false)[0];
      if(hit&&hit.faceIndex!==undefined&&hit.faceIndex!==null){const module=(hit.object as THREE.Mesh).geometry.userData.faceModules?.[hit.faceIndex];if(module)this.onModuleSelect(module);}
      return;
    }
    if(!this.sections.visible)return;
    ray.params.Line={threshold:.035};
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),this.camera);
    const hit=ray.intersectObjects(this.sections.children)[0];
    if (hit) this.onSelect(hit.object.userData.sectionId);
  };
  private navigationTimer:ReturnType<typeof setTimeout>|undefined;
  private beginNavigation(){
    clearTimeout(this.navigationTimer);
    // Reduz apenas a resolução do raster durante a órbita; malha e autoria intactas.
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,.7));
    this.render();
  }
  private endNavigation=()=>{
    clearTimeout(this.navigationTimer);
    this.navigationTimer=setTimeout(()=>{
      if(this.disposed)return;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.render();
    },120);
  };
  layout() {
    const width=this.host.clientWidth,height=this.host.clientHeight;
    if (!width || !height) return;
    if(width!==this.sizeX||height!==this.sizeY){this.renderer.setSize(width,height);this.sizeX=width;this.sizeY=height;}
    this.selectedSection.material.resolution.set(width,height);
    this.perspective.aspect=width/height; this.perspective.updateProjectionMatrix();
    const half=Math.max(this.length*.66,2.5,this.view==='top'?1.3*width/height:0);
    this.ortho.left=-half; this.ortho.right=half;
    this.ortho.top=half*height/width; this.ortho.bottom=-half*height/width;
    this.ortho.updateProjectionMatrix(); this.render();
  }
  setView(view:View) {
    this.view=view;
    const camera=view==='perspective'?this.perspective:this.ortho;
    this.camera=camera; this.controls.object=camera;
    camera.up.set(0,1,0);
    this.controls.target.set(0,.7,0);
    const distance=Math.max(this.length*1.65,7.5);
    if (view==='perspective') camera.position.set(-distance*.7,distance*.48,distance*.82);
    if (view==='side') camera.position.set(0,.7,distance);
    if (view==='front') camera.position.set(-distance,.7,0);
    if (view==='top') { camera.position.set(0,distance,0); camera.up.set(0,0,-1); }
    if (camera instanceof THREE.OrthographicCamera) camera.zoom=1;
    this.controls.enableRotate=view==='perspective';
    camera.lookAt(this.controls.target); this.controls.update(); this.layout();
  }
  update(project:Project,mesh:MeshData,selected:string,mode:MaterialMode,showSections:boolean,showWheels:boolean,showGuides:boolean,activeLine:ProfilePointId,interactive=false) {
    withGeometryCache(()=>this.updateGeometry(project,mesh,selected,mode,showSections,showWheels,showGuides,activeLine,interactive));
  }
  private updateGeometry(project:Project,mesh:MeshData,selected:string,mode:MaterialMode,showSections:boolean,showWheels:boolean,showGuides:boolean,activeLine:ProfilePointId,interactive:boolean) {
    this.project=project;
    const shape=bodyShapeKey(project);
    this.length=project.length/1000;
    this.selected=selected; this.showSections=showSections;
    if(this.lastMesh!==mesh) {
      const old=this.body.geometry; this.body.geometry=bufferGeometry(mesh,(project.sideWindows?.flatness===0||!!project.surfaceLoops?.some(l=>l.enabled&&l.kind==='window'))); old.dispose(); this.lastMesh=mesh;
      this.fenders.traverse(object=>{if(object instanceof THREE.Mesh)object.geometry.dispose();});this.fenders.clear();
      for(const part of mesh.parts??[]){const piece=new THREE.Mesh(bufferGeometry(part.mesh,(project.sideWindows?.flatness===0||!!project.surfaceLoops?.some(l=>l.enabled&&l.kind==='window'))),[this.surface,this.cavity,this.windowTrim,this.windowPillar,this.windowGlass]);piece.name=part.id;this.fenders.add(piece);}
      if(this.editing){this.silhouette.geometry.dispose();
      this.silhouette.geometry=new THREE.BufferGeometry().setFromPoints(Array.from({length:97},(_,i)=>{
        const point=guidePoint(project,i/96,0);return new THREE.Vector3(point[0]/1000,point[1]/1000,0);
      }));}
    }
    for(const material of [this.surface,this.cavity,this.windowTrim,this.windowPillar,this.windowGlass])material.wireframe=mode==='wireframe';
    this.surface.roughness=mode==='reflection'?.17:.72;
    this.surface.metalness=mode==='reflection'?.65:.12;
    configureWindowMaterials([this.surface,this.cavity,this.windowTrim,this.windowPillar,this.windowGlass],project);
    if(showSections&&this.sectionsProject!==shape){disposeGroup(this.sections);
    for (const s of project.sections) {
      const points=sectionProfile(project,s).map(p=>deformBodyPoint(project,p)).map(p=>new THREE.Vector3(...p.map(v=>v/1000) as [number,number,number]));
      const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({
        color:s.id===selected?0x83d7ff:0x5b8094, depthTest:false, transparent:true, opacity:s.id===selected?.6:.16,
      }));
      line.userData.sectionId=s.id; line.renderOrder=2; this.sections.add(line);
    }
    this.sectionsProject=shape;}
    for(const child of this.sections.children){const line=child as THREE.Line<THREE.BufferGeometry,THREE.LineBasicMaterial>;line.material.opacity=line.userData.sectionId===selected?.6:.16;line.material.color.set(line.userData.sectionId===selected?0x8be5ff:0x5b8094);}
    if(showSections&&(this.selectedProject!==shape||this.selectedId!==selected)){
      const section=project.sections.find(s=>s.id===selected);
      if(section){const points=sectionProfile(project,section,12).map(q=>deformBodyPoint(project,q)).map(q=>q.map(v=>v/1000));
        this.selectedSection.geometry.dispose();this.selectedSection.geometry=new LineGeometry().setPositions([...points.flat(),...points[0]]);
        this.selectedSectionPoints.geometry.dispose();this.selectedSectionPoints.geometry=new THREE.BufferGeometry().setFromPoints(points.filter((_,i)=>i%12===0).map(q=>new THREE.Vector3(...q as [number,number,number])));
      }
      this.selectedProject=shape;this.selectedId=selected;
    }
    this.selectedSection.visible=showSections;this.selectedSectionPoints.visible=showSections;
    const samples=interactive?32:96;
    if(showGuides&&(this.guidesProject!==shape||this.guideSamples!==samples)){disposeGroup(this.guides);
    const guideIds=['roof-center','roof-edge','shoulder','widest','rocker','underbody'] as const;
    const guideColors=[0xb7e8ff,0x8edcff,0x83d7ff,0xffc66e,0xa8f0c2,0x92a7b8];
    for(let control=0;control<guideIds.length;control++) {
      const positive=Array.from({length:samples+1},(_,i)=>guidePoint(project,i/samples,control));
      const negative=positive.map(([x,y,z])=>[x,y,-z] as [number,number,number]).reverse();
      const arcs=(end:'front'|'rear')=>{
        const a=positive[end==='front'?0:samples],b=[a[0],a[1],-a[2]] as [number,number,number];
        return Array.from({length:25},(_,i)=>endLinePoint(project,end,guideIds[control],a,b,end==='front'?1-i/24:i/24));
      };
      const linePoints=[...positive,...arcs('rear'),...negative,...arcs('front')].map(point=>new THREE.Vector3(point[0]/1000,point[1]/1000,point[2]/1000));
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints),new THREE.LineBasicMaterial({color:guideIds[control]===activeLine?0xffc66e:guideColors[control],depthTest:false,transparent:true,opacity:guideIds[control]===activeLine?1:.18}));
      line.userData.guideId=guideIds[control];line.userData.guideColor=guideColors[control];line.renderOrder=4;this.guides.add(line);

    }
    for(const character of project.characterLines.filter(l=>l.enabled)) {
      const points=Array.from({length:97},(_,i)=>{
        const t=character.points[0].t+(character.points.at(-1)!.t-character.points[0].t)*i/96;
        const point=characterPoint(project,character.id,t);return new THREE.Vector3(point[0]/1000,point[1]/1000,point[2]/1000);
      });
      const guide=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xa8f0c2,depthTest:false}));guide.renderOrder=4;this.guides.add(guide);
    }
    this.guidesProject=shape;this.guideSamples=samples;}
    for(const child of this.guides.children){if(child.userData.guideId){const line=child as THREE.Line<THREE.BufferGeometry,THREE.LineBasicMaterial>;line.material.color.set(line.userData.guideId===activeLine?0xffc66e:line.userData.guideColor);line.material.opacity=line.userData.guideId===activeLine?1:.18;}}
    this.sections.visible=showSections;
    this.guides.visible=showGuides;
    if(showWheels&&this.wheelsProject!==project){disposeGroup(this.wheels);
    for (const position of axlePositions(project)) {
      const x=position/1000;
      const width=(project.modularBody?.assembly?.width??sampleSection(project,x*1000/project.length+.5).width)/1000,radius=(project.modularBody?.assembly?.wheelRadius??330)/1000;
      for (const z of [-(width/2-.035),width/2-.035]) {
        const tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.20,40),new THREE.MeshStandardMaterial({color:0x272b30,roughness:.94}));
        tire.rotation.x=Math.PI/2; tire.position.set(x,radius,z);
        const rim=new THREE.Mesh(new THREE.CylinderGeometry(radius*.61,radius*.61,.205,24),new THREE.MeshStandardMaterial({color:0x59636e,metalness:.65,roughness:.35}));
        rim.rotation.x=Math.PI/2; rim.position.copy(tire.position);
        this.wheels.add(tire,rim);
      }
    }
    this.wheelsProject=project;}
    this.wheels.visible=showWheels;
    this.layout();
  }
  projectWorld(point:[number,number,number]):{x:number;y:number;visible:boolean}{
    const ndc=new THREE.Vector3(...point).multiplyScalar(.001).project(this.camera);
    return {x:(ndc.x+1)/2*this.sizeX,y:(1-ndc.y)/2*this.sizeY,visible:ndc.z>=-1&&ndc.z<=1&&Math.abs(ndc.x)<1.2&&Math.abs(ndc.y)<1.2};
  }
  startCanvasDrag(point:[number,number,number],x:number,y:number,axis?:0|1|2,profile=false,editingPlane?:CanvasPlane){
    const anchor=new THREE.Vector3(...point).multiplyScalar(.001),direction=this.camera.getWorldDirection(new THREE.Vector3());
    let normal=profile?new THREE.Vector3(1,0,0):direction.clone();
    if(editingPlane&&axis===undefined){const axes=planeAxes[editingPlane],index=[0,1,2].find(i=>!axes.includes(i as 0|1|2))!;normal=new THREE.Vector3(index===0?1:0,index===1?1:0,index===2?1:0);if(Math.abs(direction.dot(normal))<.04)return null;}
    const vector=axis===undefined?null:new THREE.Vector3(axis===0?1:0,axis===1?1:0,axis===2?1:0);
    if(vector){normal=direction.clone().addScaledVector(vector,-direction.dot(vector)).normalize();if(normal.lengthSq()<.001)return null;}
    const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,anchor),camera=this.camera.clone(),rect=this.renderer.domElement.getBoundingClientRect();camera.updateMatrixWorld();
    const hit=(cx:number,cy:number)=>{const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((cx-rect.left)/rect.width*2-1,-(cy-rect.top)/rect.height*2+1),camera);return ray.ray.intersectPlane(plane,new THREE.Vector3());};
    const start=hit(x,y);if(!start)return null;
    return (cx:number,cy:number):[number,number,number]|null=>{const end=hit(cx,cy);if(!end)return null;const delta=end.sub(start).multiplyScalar(1000);if(vector)return vector.clone().multiplyScalar(delta.dot(vector)).toArray() as [number,number,number];return delta.toArray() as [number,number,number];};
  }
  setEditing(editing:boolean) {this.editing=editing;this.render();}
  markerList():EditMarker[] {
    const p=this.project;
    if(!p||!this.editing) return [];
    const markers:EditMarker[]=[];
    for(const s of p.sections) {
      const kinds:VisualControl[]=s.id===this.selected?['roof','shoulder','width','roofWidth','position']:
        this.view==='side'?['roof']:this.view==='top'?['width']:[];
      for(const kind of kinds) {
        if(kind==='position'&&(s.t===0||s.t===1)) continue;
        const anchor=controlAnchor(p,s,kind),point=new THREE.Vector3(...anchor.point).multiplyScalar(.001);
        const direction=this.camera instanceof THREE.PerspectiveCamera?point.clone().sub(this.camera.position).normalize():this.camera.getWorldDirection(new THREE.Vector3());
        if(Math.abs(direction.dot(new THREE.Vector3(...anchor.axis)))>.98) continue;
        const ndc=point.project(this.camera);
        if(Math.abs(ndc.x)>.96||Math.abs(ndc.y)>.96||ndc.z<-1||ndc.z>1) continue;
        const value=kind==='shoulder'?s.shoulder:kind==='width'?s.width:kind==='roofWidth'?s.roofRatio*100:kind==='position'?s.t*p.length:s.roof;
        markers.push({id:`${s.id}:${kind}`,sectionId:s.id,kind,label:`${controlLabels[kind]} · ${s.name}`,value,unit:kind==='roofWidth'?'%':'mm',
          x:(ndc.x+1)/2*this.sizeX,y:(1-ndc.y)/2*this.sizeY});
      }
    }
    return markers;
  }
  startVisualDrag(marker:EditMarker,clientX:number,clientY:number):((x:number,y:number)=>number|null)|null {
    const p=this.project,s=p?.sections.find(s=>s.id===marker.sectionId);
    if(!p||!s) return null;
    const {point,axis:axisData}=controlAnchor(p,s,marker.kind),anchor=new THREE.Vector3(...point).multiplyScalar(.001),axis=new THREE.Vector3(...axisData);
    const direction=this.camera instanceof THREE.PerspectiveCamera?anchor.clone().sub(this.camera.position).normalize():this.camera.getWorldDirection(new THREE.Vector3());
    const normal=direction.clone().addScaledVector(axis,-direction.dot(axis)).normalize();
    if(normal.lengthSq()<.001) return null;
    const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,anchor),camera=this.camera.clone();
    camera.updateMatrixWorld();
    const rect=this.renderer.domElement.getBoundingClientRect();
    function intersect(x:number,y:number) {
      const ray=new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),camera);
      return ray.ray.intersectPlane(plane,new THREE.Vector3());
    }
    const start=intersect(clientX,clientY);
    if(!start) return null;
    return (x,y)=>{const hit=intersect(x,y);return hit?hit.sub(start).dot(axis)*1000:null;};
  }
  render=()=>{
    if(this.disposed) return;
    if(this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=0;if(this.disposed)return;this.silhouette.visible=this.editing&&this.view==='side';this.renderer.render(this.scene,this.camera);this.onMarkers(this.markerList());});
  };
  dispose() {
    clearTimeout(this.navigationTimer);
    this.disposed=true;if(this.frame)cancelAnimationFrame(this.frame);
    this.selectedSection.geometry.dispose();this.selectedSection.material.dispose();this.selectedSectionPoints.geometry.dispose();this.selectedSectionPoints.material.dispose();
    this.resize.disconnect(); this.controls.dispose();
    this.renderer.domElement.removeEventListener('pointerdown',this.down);
    this.renderer.domElement.removeEventListener('pointerup',this.up);
    this.fenders.traverse(object=>{if(object instanceof THREE.Mesh)object.geometry.dispose();});this.fenders.clear();
    this.body.geometry.dispose(); this.surface.dispose(); this.cavity.dispose();this.windowTrim.dispose();this.windowPillar.dispose();this.windowGlass.dispose();
    disposeGroup(this.modulePreview); disposeGroup(this.sections); disposeGroup(this.guides); disposeGroup(this.wheels); this.grid.dispose();
    this.environment.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
    this.silhouette.geometry.dispose();this.silhouette.material.dispose();
  }
}
