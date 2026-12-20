export function geometry(a,w,h){const d=(i,j)=>Math.hypot((a[i].x-a[j].x)*w,(a[i].y-a[j].y)*h);const scale=d(33,263),width=d(61,291),opening=d(13,14);return {motionFeatures:scale>0?[[13,14],[78,308],[82,87],[312,317],[61,291]].map(([i,j])=>d(i,j)/scale):null,lipWidthPx:width,lipOpeningPx:opening,openingRatio:width?opening/width:null,jawToNosePx:d(152,1),normalizedWidth:scale?width/scale:null,normalizedJaw:scale?d(152,1)/scale:null,shape:!width?'indeterminado':opening/width<.025?'fechada':opening/width>.25?'aberta ampla':'aberta parcial',center:[a[1].x,a[1].y],scale:scale/w};}
export class Tracker{constructor(){this.reset()}reset(){this.tracks=[];this.next=1;} update(faces,t){this.tracks=this.tracks.filter(x=>t-x.t<=.5);const pairs=[];faces.forEach((f,i)=>this.tracks.forEach((p,j)=>{const cost=Math.hypot(f.center[0]-p.center[0],f.center[1]-p.center[1])/Math.max(.03,p.scale)+Math.abs(Math.log(Math.max(.001,f.scale)/Math.max(.001,p.scale)))*.3;if(cost<.8)pairs.push({i,j,cost});}));pairs.sort((a,b)=>a.cost-b.cost);const used=new Set(),assigned=new Map();for(const p of pairs){if(!used.has(p.j)&&!assigned.has(p.i)){used.add(p.j);assigned.set(p.i,this.tracks[p.j].id);}}return faces.map((f,i)=>{const id=assigned.get(i)??this.next++;this.tracks=this.tracks.filter(p=>p.id!==id);this.tracks.push({id,t,center:f.center,scale:f.scale});return {...f,trackId:id};});}}
export function segments(rows,id){const out=[];let current=null,prev=null;for(const r of rows){const f=r.faces.find(f=>f.trackId===id);const active=f?.openingRatio!=null&&f.openingRatio>=.05;if(active){if(!current||r.time-prev>.3){current={start:r.time,end:r.time,samples:0,peak:0};out.push(current);}current.end=r.time;current.samples++;current.peak=Math.max(current.peak,f.openingRatio);prev=r.time;}else{current=null;prev=null;}}return out;}

// Low motion is a candidate boundary, not proof of silence or a word boundary.
export function adaptiveTimeline(rows,id,duration,target=4){
  if(!Number.isFinite(duration)||duration<=0||!rows.length||!id)return [];
  const sorted=[...rows].filter(r=>Number.isFinite(r.time)).sort((a,b)=>a.time-b.time);
  let prev=null; const motion=[];
  for(const r of sorted){
    const f=r.faces.find(f=>f.trackId===id);
    const vals=f?.motionFeatures;
    if(!Array.isArray(vals)||!vals.every(Number.isFinite)){prev=null;continue;}
    if(prev&&r.time>prev.time&&r.time-prev.time<=0.5){
      const score=Math.hypot(...vals.map((v,i)=>v-prev.vals[i]))/(r.time-prev.time);
      motion.push({time:r.time,score});
    }
    prev={time:r.time,vals};
  }
  const smooth=motion.map((m,i)=>{
    const window=motion.slice(Math.max(0,i-2),i+3).filter(x=>Math.abs(x.time-m.time)<=.3).map(x=>x.score).sort((a,b)=>a-b);
    return {time:m.time,score:window[Math.floor(window.length/2)]};
  });
  const cuts=[{time:0,boundary:'start'}];
  while(duration-cuts.at(-1).time>target+2){
    const start=cuts.at(-1).time,ideal=start+target;
    const choices=smooth.filter(x=>x.time>=Math.max(start+2,ideal-1)&&x.time<=Math.min(duration-2,ideal+1));
    choices.sort((a,b)=>a.score-b.score||Math.abs(a.time-ideal)-Math.abs(b.time-ideal));
    const cut=choices[0];
    cuts.push({time:cut?.time??ideal,boundary:cut?'low-motion candidate':'fixed fallback'});
  }
  cuts.push({time:duration,boundary:'end'});
  return cuts.slice(0,-1).map((a,i)=>({start:a.time,end:cuts[i+1].time,endBoundary:cuts[i+1].boundary}));
}
