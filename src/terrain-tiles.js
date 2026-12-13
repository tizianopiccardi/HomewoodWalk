import * as T from 'three'

// Partition after computing normals on the continuous terrain. Duplicate
// only vertices along tile edges, including their original smooth normals.
export function terrainTiles(scene,{geometry,material},instances){
 const {position}=geometry.attributes,index=geometry.index.array
 const sections=new Map(),size=instances.multiDraw?44:150
 const point=new T.Vector3()
 for(let i=0;i<index.length;i+=3){
  point.fromBufferAttribute(position,index[i])
  const key=Math.floor(point.x/size)*1024+Math.floor(point.z/size)
  if(!sections.has(key))sections.set(key,{faces:[],bounds:new T.Box3()})
  const {faces,bounds}=sections.get(key)
  for(let j=i;j<i+3;j++){
   const id=index[j]
   faces.push(id)
   bounds.expandByPoint(point.fromBufferAttribute(position,id))
  }
 }
 if(!instances.multiDraw){
  // Ordinary draws can share the original vertex attributes directly.
  for(const {faces,bounds} of sections.values()){
   const geo=new T.BufferGeometry()
   for(const [key,attr] of Object.entries(geometry.attributes))geo.setAttribute(key,attr)
   geo.setIndex(faces)
   geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
   const mesh=new T.Mesh(geo,material)
   instances.groundTile(mesh,bounds)
   mesh.receiveShadow=true;scene.add(mesh)
  }
  return
 }
 // BatchedMesh requires local indices for every tile. Reuse one lookup
 // table and clear only the entries visited by the current tile.
 const local=new Int32Array(position.count).fill(-1)
 let count=0
 for(const tile of sections.values()){
  const vertices=tile.vertices=[]
  for(let j=0;j<tile.faces.length;j++){
   const id=tile.faces[j]
   if(local[id]===-1)local[id]=vertices.push(id)-1
   tile.faces[j]=local[id]
  }
  count+=vertices.length
  for(const id of vertices)local[id]=-1
 }
 const mesh=instances.groundBatch(sections.size,count,index.length,material)
 for(const {faces,bounds,vertices} of sections.values()){
  const geo=new T.BufferGeometry().setIndex(faces)
  for(const [name,attr] of Object.entries(geometry.attributes)){
   const copy=new T.BufferAttribute(new attr.array.constructor(vertices.length*attr.itemSize),attr.itemSize,attr.normalized)
   for(let i=0;i<vertices.length;i++)copy.copyAt(i,attr,vertices[i])
   geo.setAttribute(name,copy)
  }
  const id=mesh.addInstance(mesh.addGeometry(geo))
  instances.groundTile(mesh,bounds,id)
 }
 scene.add(mesh)
}
