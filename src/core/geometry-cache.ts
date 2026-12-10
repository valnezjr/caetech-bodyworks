let current:WeakMap<object,Map<string,unknown>>|undefined;
// Cache limitado a uma operação: não fica obsoleto se a autoria for alterada.
export function withGeometryCache<T>(operation:()=>T):T{
  if(current)return operation();
  current=new WeakMap();try{return operation();}finally{current=undefined;}
}
export function cachedGeometry<T>(owner:object,key:string,compute:()=>T):T{
  if(!current)return compute();let values=current.get(owner);
  if(!values){values=new Map();current.set(owner,values);}
  if(values.has(key))return values.get(key) as T;
  const value=compute();values.set(key,value);return value;
}
export function cachedSectionGeometry<T>(owner:object,key:string,section:object,compute:()=>T):T{
  if(!current)return compute();
  const values=cachedGeometry(owner,key,()=>new WeakMap<object,T>()),known=values.get(section);
  if(known!==undefined)return known;const value=compute();values.set(section,value);return value;
}
