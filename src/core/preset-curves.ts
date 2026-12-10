import type {BezierCurve,Vec2} from './bezier.ts';
// Interpolação monotônica dos controles iniciais, sem overshoot entre estações.
export function presetCurve(stations:readonly number[],values:Vec2[]):BezierCurve{
 const slope=(i:number,j:number)=>(values[i+1][j]-values[i][j])/(stations[i+1]-stations[i]);
 const tangent=(i:number,j:number)=>{
  if(i===0)return slope(0,j);if(i===values.length-1)return slope(i-1,j);
  const a=slope(i-1,j),b=slope(i,j);return a*b<=0?0:2*a*b/(a+b);
 };
 return {density:0,knots:values.map((value,i)=>({u:stations[i],value,
  incoming:value.map((v,j)=>v-tangent(i,j)*(stations[i]-(stations[i-1]??stations[i]))/3) as Vec2,
  outgoing:value.map((v,j)=>v+tangent(i,j)*((stations[i+1]??stations[i])-stations[i])/3) as Vec2}))};
}
