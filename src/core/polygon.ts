export type Point2=[number,number];
const cross=(a:Point2,b:Point2,c:Point2)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function polygonArea(poly:Point2[]){return poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2;}
export function pointInPolygon(q:Point2,poly:Point2[]):boolean{
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(Math.abs(cross(a,b,q))<=length*1e-8&&q[0]>=Math.min(a[0],b[0])-1e-8&&q[0]<=Math.max(a[0],b[0])+1e-8&&q[1]>=Math.min(a[1],b[1])-1e-8&&q[1]<=Math.max(a[1],b[1])+1e-8)return true;
    if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }return inside;
}
export function simplePolygon(poly:Point2[]):boolean{
  if(poly.length<3)return false;
  for(let i=0;i<poly.length;i++)for(let j=i+2;j<poly.length;j++){
    if(i===0&&j===poly.length-1)continue;
    const a=poly[i],b=poly[(i+1)%poly.length],c=poly[j],d=poly[(j+1)%poly.length];
    if(cross(a,b,c)*cross(a,b,d)<-1e-20&&cross(c,d,a)*cross(c,d,b)<-1e-20)return false;
  }return Math.abs(polygonArea(poly))>1e-12;
}
export function convexPieces(poly:Point2[]):Point2[][]{
  const sign=polygonArea(poly)>0?1:-1;
  if(poly.every((a,i)=>cross(a,poly[(i+1)%poly.length],poly[(i+2)%poly.length])*sign>=-1e-12))return [poly];
  const ids=poly.map((_,i)=>i),result:Point2[][]=[];
  while(ids.length>3){
    let ear=-1;
    for(let i=0;i<ids.length;i++){
      const indices=[ids[(i+ids.length-1)%ids.length],ids[i],ids[(i+1)%ids.length]],a=poly[indices[0]],b=poly[indices[1]],c=poly[indices[2]];
      if(cross(a,b,c)*sign<=1e-12)continue;
      if(ids.some(id=>!indices.includes(id)&&cross(a,b,poly[id])*sign>=-1e-12&&cross(b,c,poly[id])*sign>=-1e-12&&cross(c,a,poly[id])*sign>=-1e-12))continue;
      ear=i;result.push([a,b,c]);break;
    }
    if(ear<0)throw new Error('Contorno de janela não pode ser triangulado.');ids.splice(ear,1);
  }
  result.push(ids.map(id=>poly[id]));
  // Unir orelhas adjacentes quando a união continua convexa. Isso conserva
  // o contorno e evita dezenas de cortes internos artificiais na mesma janela.
  let joined=true;
  while(joined){
    joined=false;
    merge:for(let i=0;i<result.length;i++)for(let j=i+1;j<result.length;j++){
      const a=result[i],b=result[j];
      for(let k=0;k<a.length;k++)for(let l=0;l<b.length;l++){
        if(a[k]!==b[(l+1)%b.length]||a[(k+1)%a.length]!==b[l])continue;
        const polygon=[...Array.from({length:a.length},(_,n)=>a[(k+1+n)%a.length]),...Array.from({length:b.length-2},(_,n)=>b[(l+2+n)%b.length])];
        if(!polygon.every((q,n)=>cross(q,polygon[(n+1)%polygon.length],polygon[(n+2)%polygon.length])*sign>=-1e-12))continue;
        result[i]=polygon;result.splice(j,1);joined=true;break merge;
      }
    }
  }
  return result;
}
