import * as THREE from 'three';
import {presets,sample,canonical,required} from './animation-recipes.js';
export {presets,canonical,required};
export function buildProcedural({model,bones,rest,name,facing=1,strength=1,durationScale=1,clipName=name}){
 if(!presets[name]||!model||!bones.length)throw Error('Selecione um rig compatível.');
 const byName=new Map(bones.map(b=>[canonical(b.name),b]));
 const missing=required.filter(n=>!byName.has(n));if(missing.length)throw Error('Rig incompatível: '+missing.join(', '));
 model.parent?.updateWorldMatrix(true,false);
 const matrices=new Map();
 function world(o){if(!o)return new THREE.Matrix4();if(matrices.has(o))return matrices.get(o);const t=rest.get(o);if(!t)return o.matrixWorld.clone();const m=world(o.parent).clone().multiply(new THREE.Matrix4().compose(t.p,t.q,t.s));matrices.set(o,m);return m;}
 const pos=b=>new THREE.Vector3().setFromMatrixPosition(world(b));
 const head=pos(byName.get('Head')), foot=pos(byName.get('Foot_L'));const height=Math.max(.001,Math.abs(head.y-foot.y));
 const parentInv=world(byName.get('Pelvis').parent).clone().invert();
 const vertical=new THREE.Vector3(0,height,0).applyMatrix4(parentInv).sub(new THREE.Vector3().applyMatrix4(parentInv));
 const axes=new Map(),baseline=new Map();
 for(const [n,b] of byName){const q=new THREE.Quaternion();world(b).decompose(new THREE.Vector3(),q,new THREE.Vector3());axes.set(n,q.invert());if(n.startsWith('UpperArm_')){const next=byName.get(n.replace('UpperArm','Forearm'));if(next){const d=pos(next).sub(pos(b));const sign=Math.sign(d.x)||1;const current=Math.atan2(d.y,d.x);const target=Math.atan2(-1,.12*sign);let z=target-current;while(z>Math.PI)z-=2*Math.PI;while(z<-Math.PI)z+=2*Math.PI;baseline.set(n,{z,sign});}}}
 const duration=presets[name].duration*durationScale,n=Math.max(12,Math.ceil(duration*24)),times=Array.from({length:n+1},(_,i)=>duration*i/n),samples=times.map((_,i)=>sample(name,i/n,strength));
 const tracks=[];
 for(const [key,b] of byName){const t=rest.get(b);if(!t)continue;const qvals=[],pvals=[];let previous=null;
  for(const frame of samples){const a=frame.angles[key]||[0,0,0],base=baseline.get(key);const z=base?base.z+THREE.MathUtils.degToRad(a[2]*base.sign):THREE.MathUtils.degToRad(a[2]);
   // Convert a rest-world rotation into the bone's local coordinate system; works with both rig orientations.
   const delta=new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(a[0]*facing),THREE.MathUtils.degToRad(a[1]*facing),z,'XYZ'));
   const inv=axes.get(key);const q=t.q.clone().multiply(inv.clone().multiply(delta).multiply(inv.clone().invert())).normalize();if(previous&&previous.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);qvals.push(...q.toArray());previous=q;
   if(key==='Pelvis')pvals.push(...t.p.clone().addScaledVector(vertical,frame.bob).toArray());
  }
  tracks.push(new THREE.QuaternionKeyframeTrack(b.uuid+'.quaternion',times,qvals));if(pvals.length)tracks.push(new THREE.VectorKeyframeTrack(b.uuid+'.position',times,pvals));
 }
 return new THREE.AnimationClip(clipName,duration,tracks);
}
