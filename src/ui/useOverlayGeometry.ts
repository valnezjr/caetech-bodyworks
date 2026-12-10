import {useMemo,useRef} from 'react';
import type {DependencyList} from 'react';
import {withGeometryCache} from '../core/geometry-cache.ts';
let nextGeneration=0;
// Contrato comum dos editores: autoria calcula mundo; câmera só projeta esse mundo.
// As dependências devem representar dados de autoria/seleção, nunca a câmera.
export function useOverlayGeometry<T>(build:()=>T,dependencies:DependencyList){
 const builds=useRef(0),generation=useRef(0);
 const data=useMemo(()=>{builds.current++;generation.current=++nextGeneration;return withGeometryCache(build);},dependencies);
 return {data,builds:builds.current,generation:generation.current};
}
