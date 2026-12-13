// Original low-poly study for the science lawn. Model the broad, folded
// masses as an implicit surface. Only a quantized indexed mesh ships.
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import {MeshBasicMaterial} from 'three'
import {writeFileSync} from 'node:fs'
const n=62
const field=new MarchingCubes(n,new MeshBasicMaterial(),false,false,60000)
field.isolation=0
const lobes=[
 [-1.1,.21,.38,.68,.23,.49,-.19],[-1.46,.25,.51,.28,.14,.38,.28],
 [-.62,.5,.12,.44,.44,.61,.17],[-.37,.61,.36,.58,.29,.56,-.3],
 [-.94,.91,.18,.71,.235,.36,-.54],[-1.41,1.24,.14,.49,.108,.19,-.74],
 [-.17,.89,.67,.33,.42,.30,.16],[.09,1.05,.05,.56,.45,.74,-.1],
 [-.14,1.36,-.19,.48,.39,.49,-.44],[.47,1.15,.03,.42,.366,.6,-.15],
 [.85,.79,-.09,.42,.71,.515,-.45],[1.24,.43,.26,.365,.312,.44,.7],
 [1.15,.62,.34,.217,.52,.266,-.96],[1.43,.61,.14,.192,.29,.22,-.38],
 [.57,.55,-.56,.42,.59,.49,-.25],[-.6,.61,-.77,.4,.37,.42,.64]
].map(([x,y,z,w,h,d,a])=>[x,y,z,w,h,d,Math.cos(a),Math.sin(a)])
const norm=(x,y,z)=>Math.sqrt(x*x+y*y+z*z)
for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 const x=4*i/n-2,y=4*j/n-1.1,z=4*k/n-2
 let f=1
 const a=x+.039*Math.sin(14*y+3*z)+.037*Math.sin(9*z-5*y)
 const b=y+.045*Math.sin(9*x+5*z)+.025*Math.cos(z*17-3*x)
 const c=z+.057*Math.cos(x*8+y*9)+.035*Math.sin(15*y-7*x)
 for(const [u,v,t,w,h,d,C,S] of lobes){
  const q=(norm(((a-u)*C+(b-v)*S)/w,((b-v)*C-(a-u)*S)/h,(c-t)/d)-1)*Math.min(w,h,d)
  f=Math.min(f,q)-.035*Math.max(0,1-Math.abs(q-f)/.14)**2
 }
 const relief=.017*Math.cos(32*a+24*b-21*c)*Math.sin(18*x-4*y+9*z)
 field.field[i+n*(j+n*k)]=-Math.max(-y,f+relief)
}
field.update()
const index=[],verts=[],seen=new Map(),p=field.geometry.attributes.position
for(let i=0;i<field.count;i++){
 const v=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*20000))
 if(!seen.has(v.join())){seen.set(v.join(),verts.length/3);verts.push(...v)}
 index.push(seen.get(v.join()))
}
if(!index.length||verts.length/3>=65536)throw Error('Invalid mesh')
writeFileSync('public/assets/court-bronze.bin',Buffer.concat([Buffer.from(new Uint32Array([verts.length]).buffer),Buffer.from(new Int16Array(verts).buffer),Buffer.from(new Uint16Array(index).buffer)]))
console.log(verts.length/3,'vertices',index.length/3,'triangles')
