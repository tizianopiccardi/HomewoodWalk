// Only a second physical press can start a sprint. A long first hold or
// OS keyboard repeat isn't a double tap. The second press must stay down.
export class Stride {
 keys=new Set()
 lastUp=-Infinity
 sprint=false
 down({code,timeStamp,repeat}){
  if(repeat||this.keys.has(code))return
  if(code==='ArrowUp'){
   this.sprint=timeStamp-this.lastUp<=310
   this.lastUp=this.sprint?-Infinity:timeStamp
  }
  this.keys.add(code)
 }
 up({code}){
  this.keys.delete(code)
  if(code==='ArrowUp')this.sprint=false
 }
 clear(){this.keys.clear();this.lastUp=-Infinity;this.sprint=false}
 get running(){return this.sprint||this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')}
}
