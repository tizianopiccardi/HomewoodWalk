// Synthesize a lift whistle and a layered boom with delayed crackles once.
// The two mono samples are shared by all launches and panned separately.
export function pyrotechnics(ctx,master,listener){
 const rate=24000,voices=new Set()
 function sample(length,fn){
  const b=ctx.createBuffer(1,rate*length,rate),data=b.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=fn(i/rate)
  return b
 }
 const noise=()=>Math.random()*2-1
 let low=0,mid=0,tick=0
 const lift=sample(1,t=>{
  low+=.06*(noise()-low)
  return .7*low*Math.exp(-5*t)+(.085*Math.sin(6.283*(580*t+380*t*t)+.19*Math.sin(69*t))+.038*noise())*Math.sin(3.14159*t)
 })
 const boom=sample(2.1,t=>{
  const n=noise()
  low+=.031*(n-low);mid+=.25*(n-mid)
  if(t>.13&&t<1.45&&Math.random()<.00125)tick=.39*Math.exp(-.7*t)
  tick*=.992
  return Math.tanh(3.7*low*Math.exp(-3*t)+1.18*mid*Math.exp(-8*t)+n*(.64*Math.exp(-38*t)+tick)+.3*Math.sin(380*t+12*Math.log(1+50*t))*Math.exp(-7*t))
 })
 function position(v){
  const eye=listener(),x=v.point[0]-eye.x,z=v.point[2]-eye.z,r=Math.hypot(x,z)
  v.pan.pan.setTargetAtTime((x*Math.cos(eye.yaw)-z*Math.sin(eye.yaw))/Math.max(2,r),ctx.currentTime,.025)
  v.gain.gain.setTargetAtTime(v.level*Math.max(0,1-r/135)/(1+r/25)/Math.sqrt(1+voices.size*.15),ctx.currentTime,.028)
  return r
 }
 function play(buffer,point,delay,offset,level,speed){
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
  gain.gain.value=0;src.buffer=buffer;src.playbackRate.value=speed
  src.connect(gain).connect(pan).connect(master)
  const v={src,pan,gain,level,point}
  const d=position(v)
  if(d>135)return
  voices.add(v)
  src.onended=()=>{voices.delete(v);src.disconnect();pan.disconnect();gain.disconnect()}
  src.start(ctx.currentTime+delay+d/343,offset)
 }
 return {
  shoot(from,delta,elapsed,seed){
   if(voices.size>=14)return
   play(lift,from,0,elapsed,.61,1)
   play(boom,from.map((n,i)=>n+delta[i]),1-elapsed,0,.85,.9+(seed%19)*.01)
  },
  update(){for(const v of voices)position(v)},
  stop(){for(const v of voices)v.src.stop();voices.clear()}
 }
}
