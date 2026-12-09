import {combatPresets,combatSample} from './combat-recipes.js';
// Procedural motion recipes. Angles in degrees in character/world axes; Y is up.
const TAU=2*Math.PI;
const sin=Math.sin, cos=Math.cos;
export const basePresets={Idle:{duration:2.4,loop:true},Walk:{duration:1,loop:true},Run:{duration:.72,loop:true},Jump:{duration:.85,loop:false},Attack:{duration:.8,loop:false},Dodge:{duration:.62,loop:false}};
export const presets={...basePresets,...combatPresets};
export {combatPresets};
export function sample(name,t,strength=1){
 if(Object.hasOwn(combatPresets,name))return combatSample(name,t,strength);
 if(!presets[name])throw Error('Preset desconhecido');
 const u=Math.max(0,Math.min(1,t)), phase=TAU*u, s=sin(phase), c=cos(phase), pulse=sin(Math.PI*u)**2;
 const out={angles:{},bob:0}; const set=(n,x=0,y=0,z=0)=>out.angles[n]=[x*strength,y*strength,z*strength];
 // Upper-arm Z values are offsets from a relaxed arm baseline (physical side applied by adapter).
 if(name==='Idle'){set('Spine',1.5*s,0,0);set('Chest',1.5*s,1.2*c,0);set('Head',-1.2*s);out.bob=.002*s;}
 if(name==='Walk'||name==='Run'){
  const run=name==='Run', amp=run?42:25;set('Spine',run?8:2,0,0);set('Chest',0,(run?8:4)*s,0);set('Pelvis',0,-4*s,2*c);set('Head',run?-5:-1,-3*s,0);
  for(const [side,sign] of [['L',1],['R',-1]]){const w=s*sign, k=c*sign;set('Thigh_'+side,-amp*w);set('Shin_'+side, (run?65:42)*Math.max(0,-k));set('Foot_'+side,-12*Math.max(0,-k)+8*w);set('UpperArm_'+side,(run?28:19)*w,0,run?5:2);set('Forearm_'+side,run?-65:-12-8*Math.max(0,w));}
  out.bob=(run?.018:.009)*(1-cos(2*phase))-(run?.025:.012);
 }
 if(name==='Jump'){set('Spine',10*pulse);set('Chest',-5*pulse);for(const side of ['L','R']){set('Thigh_'+side,-35*pulse);set('Shin_'+side,65*pulse);set('Foot_'+side,-15*pulse);set('UpperArm_'+side,-35*pulse,0,22*pulse);set('Forearm_'+side,-25*pulse);}out.bob=.025*pulse;}
 if(name==='Attack'){const wind=Math.exp(-(((u-.22)/.13)**2)),strike=Math.exp(-(((u-.49)/.15)**2));const envelope=sin(Math.PI*u);set('Pelvis',0,12*(wind-strike)*envelope);set('Chest',5*strike*envelope,25*(wind-strike)*envelope);set('UpperArm_R',(-65*strike+25*wind)*envelope,-15*strike*envelope,12*wind*envelope);set('Forearm_R',(-85*wind-12*strike)*envelope);set('UpperArm_L',-20*pulse,0,8*pulse);set('Forearm_L',-35*pulse);for(const side of ['L','R']){set('Thigh_'+side,-12*pulse);set('Shin_'+side,22*pulse);}out.bob=-.018*pulse;}
 if(name==='Dodge'){set('Spine',18*pulse,0,12*pulse);set('Chest',6*pulse,0,8*pulse);for(const side of ['L','R']){set('Thigh_'+side,-30*pulse);set('Shin_'+side,55*pulse);set('UpperArm_'+side,-15*pulse,0,18*pulse);set('Forearm_'+side,-40*pulse);}out.bob=-.09*pulse;}
 out.bob*=strength;return out;
}
export function canonical(name){const n=name.replace(/\./g,'_');return n==='Hips'?'Pelvis':n;}
export const required=['Pelvis','Spine','Chest','Head',...['L','R'].flatMap(s=>['UpperArm','Forearm','Thigh','Shin','Foot'].map(n=>n+'_'+s))];
