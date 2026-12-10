import * as THREE from 'three';
import type {Project} from '../core/project.ts';
import {windowMaterialRegions} from '../core/side-windows.ts';
export function configureWindowMaterials(materials:THREE.MeshStandardMaterial[],project:Project){
  const w=project.sideWindows,trim=materials[2],pillar=materials[3],glass=materials[4];
  trim.color.set(w?.trimColor??'#141b21');trim.roughness=.84;trim.metalness=0;trim.envMapIntensity=.45;
  pillar.color.copy(w?.pillarFinish==='black'?new THREE.Color('#171d24'):materials[0].color);
  pillar.roughness=w?.pillarFinish==='black'?.5:materials[0].roughness;
  pillar.metalness=w?.pillarFinish==='black'?0:materials[0].metalness;
  pillar.envMapIntensity=w?.pillarFinish==='black'?1:materials[0].envMapIntensity;
  glass.color.set(w?.glassColor??'#405e70');glass.opacity=w?.opacity??(project.surfaceLoops?.some(l=>l.enabled&&l.kind==='window')?.88:.48);glass.roughness=w?.roughness??.12;
  glass.transparent=true;glass.depthWrite=false;glass.side=THREE.DoubleSide;glass.metalness=0;glass.envMapIntensity=1;
  if(project.modularBody?.assembly){glass.opacity=.96;glass.depthWrite=true;glass.roughness=.2;glass.envMapIntensity=.65;}
  windowMaterialRegions.forEach((region,i)=>{materials[i+2].name=region.semanticSlotId;materials[i+2].userData={...region,sdkValidated:false};});
}
export function createBodyMaterials(project:Project){
  const materials=[new THREE.MeshStandardMaterial({name:'Body',color:0xa9b8c4,roughness:.55,metalness:.1}),
    new THREE.MeshStandardMaterial({name:'Wheelwell',color:0x303842,roughness:.96,metalness:0}),
    new THREE.MeshStandardMaterial(),new THREE.MeshStandardMaterial(),new THREE.MeshStandardMaterial()];
  configureWindowMaterials(materials,project);return materials;
}
