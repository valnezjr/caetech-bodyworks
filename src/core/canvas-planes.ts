import type {CanvasPath,Point3} from './canvas-edit.ts';
export type CanvasPlane='XY'|'XZ'|'YZ';
export const planeAxes:Record<CanvasPlane,[0|1|2,0|1|2]>={XY:[0,1],XZ:[0,2],YZ:[1,2]};
export function canvasPlanes(path:CanvasPath,knot?:number):CanvasPlane[]{
  if(path.joinedEndpoints&&knot!==undefined&&(knot===0||knot===path.curve.knots.length-1)&&path.gain(.5)[1]!==0)return ['XY','XZ','YZ'];
  if(path.wheel)return path.wheel.mode==='section'?['YZ','XZ','XY']:['XY'];
  if(path.window)return ['XY'];
  if(path.meridian)return ['XY'];
  if(path.profile)return ['YZ','XY'];
  if(path.end)return ['YZ','XZ','XY'];
  if(path.axis===1)return ['XZ'];
  return path.basePoint&&path.gain(.5)[1]!==0?['XY','XZ']:['XY'];
}
export function projectToCanvasPlane(point:Point3,anchor:Point3,plane:CanvasPlane):Point3{
  const axes=planeAxes[plane];return point.map((v,i)=>axes.includes(i as 0|1|2)?v:anchor[i]) as Point3;
}
