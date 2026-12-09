// Procedural combat poses. Pure math; timing markers are normalized suggestions for game logic.
export const combatPresets = {
 Combo:{duration:1.35,loop:false,events:[['hit_1',.30],['hit_2',.68]]},
 Shield:{duration:1.20,loop:false,events:[['guard_on',.24],['guard_off',.81]]},
 Cast:{duration:1.40,loop:false,events:[['release',.70]]},
 Special:{duration:1.60,loop:false,events:[['release',.58]]},
 Ultimate:{duration:2.40,loop:false,events:[['release',.65]]},
 Hit:{duration:.45,loop:false,events:[['reaction',.18]]},
 Death:{duration:1.35,loop:false,events:[['defeated',.88]]},
 Victory:{duration:1.80,loop:false,events:[]}
};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const bump=(u,a,b,c,d)=>smooth((u-a)/(b-a))*(1-smooth((u-c)/(d-c)));
export function combatSample(name,u,strength=1){
 if(!combatPresets[name])throw Error('Unknown combat preset');
 u=clamp(u);const out={angles:{},bob:0};
 const set=(n,x=0,y=0,z=0)=>out.angles[n]=[x*strength,y*strength,z*strength];
 const both=(part,x,y=0,z=0)=>{for(const s of ['L','R'])set(part+'_'+s,x,y,z);};
 const crouch=(p,deep=1)=>{both('Thigh',-20*p*deep);both('Shin',38*p*deep);both('Foot',-12*p*deep);out.bob=-.045*p*deep;};
 if(name==='Combo'){
  const w=bump(u,0,.13,.17,.30),a=bump(u,.15,.30,.34,.48),w2=bump(u,.38,.51,.54,.68),b=bump(u,.53,.68,.72,1);const p=bump(u,0,.17,.72,1);
  set('Pelvis',0,10*(w-a-w2+b));set('Chest',7*(a+b),24*(w-a-w2+b));
  set('UpperArm_R',25*w-70*a-13*b,15*w-10*a,12*w+5*b);set('Forearm_R',-80*w-10*a-35*b);
  set('UpperArm_L',-15*a+25*w2-70*b,-15*w2+10*b,12*w2+5*a);set('Forearm_L',-35*a-80*w2-10*b);crouch(p,.65);
 }else if(name==='Shield'){
  const p=bump(u,0,.24,.81,1);set('Spine',9*p);set('Head',-5*p);both('UpperArm',-39*p,0,12*p);both('Forearm',-88*p);crouch(p,.85);
 }else if(name==='Cast'){
  const p=bump(u,0,.30,.56,.78),r=bump(u,.48,.70,.77,1);set('Chest',-5*p+5*r);set('Head',-4*p);both('UpperArm',-40*p-72*r,0,22*p+9*r);both('Forearm',-80*p-12*r);crouch(p+r,.4);
 }else if(name==='Special'){
  const w=bump(u,0,.25,.38,.58),a=bump(u,.36,.58,.66,1);set('Chest',-7*w+12*a,23*w-27*a);set('Pelvis',0,9*w-10*a);set('UpperArm_R',24*w-94*a,15*w-10*a,23*w);set('Forearm_R',-88*w-9*a);set('UpperArm_L',-34*(w+a),0,15*(w+a));set('Forearm_L',-45*(w+a));crouch(Math.max(w,a),1);
 }else if(name==='Ultimate'){
  const w=bump(u,0,.25,.44,.65),a=bump(u,.44,.65,.73,1);set('Chest',-10*w+22*a);set('Head',-10*w+6*a);both('UpperArm',-112*w-65*a,0,25*w+28*a);both('Forearm',-42*w-8*a);crouch(Math.max(w,a),1.15);
 }else if(name==='Hit'){
  const p=bump(u,0,.18,.29,1);set('Spine',-23*p,0,8*p);set('Chest',-10*p,0,5*p);set('Head',-12*p);both('UpperArm',19*p,0,14*p);both('Forearm',-25*p);crouch(p,.45);
 }else if(name==='Death'){
  // Deliberately ends in a collapsed kneeling pose rather than resetting to idle.
  const p=smooth(u/.9);set('Pelvis',12*p);set('Spine',40*p,0,9*p);set('Chest',18*p);set('Head',25*p);both('UpperArm',-15*p,0,12*p);both('Forearm',-20*p);both('Thigh',-53*p);both('Shin',94*p);both('Foot',-18*p);out.bob=-.30*p;
 }else if(name==='Victory'){
  const p=bump(u,0,.35,.65,1);set('Chest',-9*p);set('Head',-6*p);set('UpperArm_R',-125*p,0,15*p);set('Forearm_R',-20*p);set('UpperArm_L',-20*p,0,10*p);set('Forearm_L',-34*p);
 }
 out.bob*=strength;return out;
}
export function presetForClip(name,presets){if(Object.hasOwn(presets,name))return name;const base=name.replace(/_OWL_\d+$/,'');return Object.hasOwn(presets,base)?base:null;}
export function timingManifest(clips,presets){return clips.map(c=>{const p=presetForClip(c.name,presets);const def=p&&presets[p];return {name:c.name,durationSeconds:c.duration,presetName:p,loopSuggested:def?def.loop:null,suggestedEvents:(def?.events||[]).map(([name,phase])=>({name,phase,timeSeconds:Number((phase*c.duration).toFixed(4))}))};});}
