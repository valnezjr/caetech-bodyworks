import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildMesh, sampleSection, sectionPoints, validateMesh, wheelArchIssues } from '../core/geometry.ts';
import type { MeshData } from '../core/geometry.ts';
import type { Project } from '../core/project.ts';

export type View = 'perspective' | 'side' | 'top' | 'front';
export type MaterialMode = 'clay' | 'reflection' | 'wireframe';
export function bufferGeometry(data: MeshData) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(data.positions,3));
  geometry.setAttribute('uv',new THREE.BufferAttribute(data.uv,2));
  if(data.regions) {
    const ordered=new Uint32Array(data.indices.length);let cursor=0;
    for(const region of [0,1]) {
      const start=cursor;
      for(let i=0;i<data.regions.length;i++) if(data.regions[i]===region) {
        ordered.set(data.indices.subarray(i*3,i*3+3),cursor);cursor+=3;
      }
      if(cursor>start) geometry.addGroup(start,cursor-start,region);
    }
    geometry.setIndex(new THREE.BufferAttribute(ordered,1));
  } else { geometry.setIndex(new THREE.BufferAttribute(data.indices,1)); geometry.addGroup(0,data.indices.length,0); }
  geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}

export async function exportGLB(project: Project): Promise<ArrayBuffer> {
  const data = buildMesh(project,12), errors = [...wheelArchIssues(project),...validateMesh(data)];
  if (errors.length) throw new Error(errors.join(' '));
  const geometry=bufferGeometry(data), materials=[
    new THREE.MeshStandardMaterial({name:'Body',color:0xa9b8c4,roughness:.55,metalness:.1}),
    new THREE.MeshStandardMaterial({name:'Wheelwell',color:0x303842,roughness:.96,metalness:0}),
  ];
  const body=new THREE.Mesh(geometry,materials);
  body.name='Body';
  body.userData={ generator:'Caetech Bodyworks 0.3', sdkValidated:false, units:'meters', sourceUnits:'mm', axes:project.axes };
  try {
    const result=await new GLTFExporter().parseAsync(body,{binary:true});
    if (!(result instanceof ArrayBuffer)) throw new Error('Falha ao gerar GLB.');
    return result;
  } finally { geometry.dispose(); materials.forEach(m=>m.dispose()); }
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
  body=new THREE.Mesh(new THREE.BufferGeometry(),[this.surface,this.cavity]);
  sections=new THREE.Group();
  wheels=new THREE.Group();
  grid=new THREE.GridHelper(20,40,0x444b52,0x2a3036);
  resize: ResizeObserver;
  environment: THREE.WebGLRenderTarget;
  view: View='perspective';
  length=4.4;
  showSections=true;
  selected='';
  onSelect: (id: string)=>void;
  pointerStart: [number,number] | null=null;
  disposed=false;
  lastMesh: MeshData | null=null;

  constructor(public host: HTMLElement, onSelect: (id:string)=>void) {
    this.onSelect=onSelect;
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
    this.scene.add(this.body,this.sections,this.wheels,this.grid);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.target.set(0,.7,0);
    this.controls.enableDamping=false;
    this.controls.minDistance=2; this.controls.maxDistance=20;
    this.controls.addEventListener('change',this.render);
    this.setView('perspective');
    this.resize=new ResizeObserver(()=>this.layout()); this.resize.observe(host);
    this.renderer.domElement.addEventListener('pointerdown',this.down);
    this.renderer.domElement.addEventListener('pointerup',this.up);
    this.layout();
  }
  down=(e:PointerEvent)=>{ if(e.button===0) this.pointerStart=[e.clientX,e.clientY]; };
  up=(e:PointerEvent)=>{
    if (!this.pointerStart || Math.hypot(e.clientX-this.pointerStart[0],e.clientY-this.pointerStart[1])>5 || !this.sections.visible) return;
    this.pointerStart=null;
    const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
    ray.params.Line={threshold:.035};
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),this.camera);
    const hit=ray.intersectObjects(this.sections.children)[0];
    if (hit) this.onSelect(hit.object.userData.sectionId);
  };
  layout() {
    const width=this.host.clientWidth,height=this.host.clientHeight;
    if (!width || !height) return;
    this.renderer.setSize(width,height);
    this.perspective.aspect=width/height; this.perspective.updateProjectionMatrix();
    const half=Math.max(this.length*.66,2.5);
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
    if (view==='top') { camera.position.set(0,distance,0); camera.up.set(1,0,0); }
    if (camera instanceof THREE.OrthographicCamera) camera.zoom=1;
    this.controls.enableRotate=view==='perspective';
    camera.lookAt(this.controls.target); this.controls.update(); this.layout();
  }
  update(project:Project,mesh:MeshData,selected:string,mode:MaterialMode,showSections:boolean,showWheels:boolean) {
    this.length=project.length/1000;
    this.selected=selected; this.showSections=showSections;
    if(this.lastMesh!==mesh) {
      const old=this.body.geometry; this.body.geometry=bufferGeometry(mesh); old.dispose(); this.lastMesh=mesh;
    }
    this.surface.wireframe=this.cavity.wireframe=mode==='wireframe';
    this.surface.roughness=mode==='reflection'?.17:.72;
    this.surface.metalness=mode==='reflection'?.65:.12;
    disposeGroup(this.sections); disposeGroup(this.wheels);
    for (const s of project.sections) {
      const points=sectionPoints(project,s).map(p=>new THREE.Vector3(...p.map(v=>v/1000) as [number,number,number]));
      const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({
        color:s.id===selected?0x83d7ff:0x5b8094, depthTest:false, transparent:true, opacity:s.id===selected?1:.5,
      }));
      line.userData.sectionId=s.id; line.renderOrder=2; this.sections.add(line);
    }
    this.sections.visible=showSections;
    for (const x of [-project.wheelbase/2000,project.wheelbase/2000]) {
      const width=sampleSection(project,x*1000/project.length+.5).width/1000;
      for (const z of [-(width/2-.035),width/2-.035]) {
        const tire=new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.20,40),new THREE.MeshStandardMaterial({color:0x272b30,roughness:.94}));
        tire.rotation.x=Math.PI/2; tire.position.set(x,.33,z);
        const rim=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.205,24),new THREE.MeshStandardMaterial({color:0x59636e,metalness:.65,roughness:.35}));
        rim.rotation.x=Math.PI/2; rim.position.copy(tire.position);
        this.wheels.add(tire,rim);
      }
    }
    this.wheels.visible=showWheels;
    this.layout();
  }
  render=()=>{ if(!this.disposed) this.renderer.render(this.scene,this.camera); };
  dispose() {
    this.disposed=true;
    this.resize.disconnect(); this.controls.dispose();
    this.renderer.domElement.removeEventListener('pointerdown',this.down);
    this.renderer.domElement.removeEventListener('pointerup',this.up);
    this.body.geometry.dispose(); this.surface.dispose(); this.cavity.dispose();
    disposeGroup(this.sections); disposeGroup(this.wheels); this.grid.dispose();
    this.environment.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
