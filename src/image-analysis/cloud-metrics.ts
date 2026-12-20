import type { SceneMetrics } from '../owl-core-client'
type SceneFrame={t:number;duration:number;light:number;change:number;cut:boolean;still:boolean}
const round=(v:number,max:number)=>Math.round(Math.max(0,Math.min(max,v))*100)/100
export function cloudMetrics(frames:readonly SceneFrame[],video:boolean):SceneMetrics {
  if(!frames.length||frames.length>2000000)throw Error('invalid scene')
  let light=0,change=0,sceneCuts=0,stillFrames=0
  for(const f of frames){
    if(![f.light,f.change,f.t,f.duration].every(Number.isFinite))throw Error('invalid scene')
    light+=f.light;change+=f.change;sceneCuts+=Number(!!f.cut);stillFrames+=Number(!!f.still)
  }
  const last=frames[frames.length-1]
  return {mediaType:video?'video':'image',frames:frames.length,durationSec:video?round(last.t+last.duration-frames[0].t,86400):0,avgLightPct:round(100*light/frames.length,100),avgChangePct:round(100*change/frames.length,100),sceneCuts,stillFrames}
}
