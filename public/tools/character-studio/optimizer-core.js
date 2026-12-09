// Geometry compaction: surviving vertex attributes are copied exactly, never reweighted.
export const levels={high:{target:50000,texture:2048,error:.008},normal:{target:25000,texture:1024,error:.015},mobile:{target:12000,texture:512,error:.025}};
export function compact(indices,attributes){
 const pos=attributes.position;if(!pos||pos.size!==3)throw Error('POSITION invalida');
 const count=pos.array.length/3;const remap=new Int32Array(count);remap.fill(-1);const used=[];
 if(indices.length%3||!indices.length)throw Error('Indices invalidos');
 const mapped=new Uint32Array(indices.length);
 for(let i=0;i<indices.length;i++){const v=indices[i];if(!Number.isInteger(v)||v<0||v>=count)throw Error('Indice fora da malha');if(remap[v]<0){remap[v]=used.length;used.push(v);}mapped[i]=remap[v];}
 const result={};for(const [name,a] of Object.entries(attributes)){if(a.array.length!==count*a.size)throw Error('Atributo inconsistente: '+name);const arr=new a.array.constructor(used.length*a.size);for(let i=0;i<used.length;i++){const src=used[i]*a.size;for(let j=0;j<a.size;j++)arr[i*a.size+j]=a.array[src+j];}result[name]={...a,array:arr};}
 return {indices:used.length<=65536?new Uint16Array(mapped):mapped,attributes:result,used};
}
export function skinAttributes(weights,joints,count,boneCount){
 if(!weights||!joints||weights.length!==count*4||joints.length!==count*4)throw Error('Skinning invalido');
 const totals=new Float64Array(boneCount);
 for(let i=0;i<count;i++){let sum=0;for(let k=0;k<4;k++){const j=joints[i*4+k],w=weights[i*4+k];if(!Number.isInteger(j)||j<0||j>=boneCount||!Number.isFinite(w)||w<0)throw Error('Peso ou osso invalido');totals[j]+=w;sum+=w;}if(Math.abs(sum-1)>.015)throw Error('Pesos nao normalizados: vertice '+i);}
 const chosen=Array.from({length:boneCount},(_,i)=>i).filter(i=>totals[i]>0).sort((a,b)=>totals[b]-totals[a]).slice(0,27);const map=new Map(chosen.map((j,i)=>[j,i]));const data=new Float32Array(count*chosen.length);
 for(let i=0;i<count;i++)for(let k=0;k<4;k++){const slot=map.get(joints[i*4+k]);if(slot!==undefined)data[i*chosen.length+slot]+=weights[i*4+k];}
 return {data,size:chosen.length,limited:totals.filter(x=>x>0).length>27};
}
