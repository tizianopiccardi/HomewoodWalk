import {test} from 'node:test'
import assert from 'node:assert/strict'
import {combineCuts,convexCut} from '../src/garage.js'
import {terrainMesh} from '../src/terrain-mesh.js'
import {refineTerrain} from '../src/geo.js'

// Count coincident edges by position, including vertices duplicated
// between the parent grid and a detailed patch.
function meshEdges(cuts){
 const sample=(x,z)=>x*.17-z*.09
 const grid={width:6,height:6,dx:1,dz:1,left:0,top:0,sample,y:sample}
 const terrain=refineTerrain(grid,[[1.01,1.01,3.99,3.99,4,(x,z,h)=>h+.2]])
 const axis=[0,1,2,3,4,5]
 const {coords,indices}=terrainMesh(terrain,[axis,axis],combineCuts(cuts))
 assert.ok(coords.every(Number.isFinite))
 const edges=new Map()
 const point=i=>coords.slice(i*3,i*3+3).map(n=>Math.round(n*1e6)/1e6)
 for(let i=0;i<indices.length;i+=3){
  const face=indices.slice(i,i+3).map(point)
  for(let j=0;j<3;j++){
   const a=face[j],b=face[(j+1)%3]
   if(String(a)===String(b))continue
   const key=[a,b].sort().join('/')
   if(!edges.has(key))edges.set(key,{a,b,count:0})
   edges.get(key).count++
  }
 }
 return [...edges.values()].filter(({a,b})=>![0,2].some(i=>a[i]===b[i]&&(a[i]===0||a[i]===5)))
}

test('Coarse and fine terrain share complete edges on all four sides',()=>{
 const edges=meshEdges([])
 assert.ok(edges.length>0)
 for(const {a,b,count} of edges)assert.equal(count,2,a+' to '+b)
})

test('An oblique stair cut leaves no open edges beyond its masonry footprint',()=>{
 const cut=convexCut([[1.34,1.19],[3.73,1.53],[3.42,3.71],[1.26,3.33]])
 const open=meshEdges([cut]).filter(e=>e.count===1)
 assert.ok(open.length>0)
 for(const {a,b} of open)for(const [x,,z] of [a,b])
  assert.ok(cut.edges.every(e=>e.distance([x,z])>=-1e-6),[x,z].join(','))
})
