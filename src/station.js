// Estimate the server playhead between WebSocket samples. Local wall clocks
// need not agree. A slow response should not displace a recent fast sample.
export class Station {
 tune({src,durationMs,positionMs},sent,received){
  this.src=src
  this.durationMs=durationMs
  this.sample(positionMs,sent,received,true)
 }
 sample(positionMs,sent,received,fresh=false){
  const rtt=received-sent
  if(!fresh&&received-this.last<30000&&rtt>this.rtt+25)return
  this.rtt=rtt
  this.last=received
  this.start=sent+rtt/2-positionMs
 }
 seconds(now){
  const phase=(now-this.start)%this.durationMs
  return (phase<0?phase+this.durationMs:phase)/1000
 }
}

// Shortest signed distance, so clock jitter across the loop point does
// not look like a whole song of drift.
export function drift(target,actual,period){
 const d=target-actual
 return d-period*Math.round(d/period)
}
