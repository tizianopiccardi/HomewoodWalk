"""Blender 5.x, run from the project root with --background --factory-startup.
Homewood formal bench interpreted from ULTRA G350 and G410 and JHFRE sheet 19.
Model in metres, local +Z faces the path. Precompute vertex visibility with a
Blender BVH. The browser only needs three indexed meshes, shared at every site.
"""
import bpy,bmesh,math,os,struct
from math import sin,cos,pi
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
class Part:
 def __init__(self):
  self.v=[];self.f=[];self.uv=[];self.patina=[]
 def vert(self,p,u=0,v=0,c=1):
  self.v.append(tuple(p));self.uv.append((u,v));self.patina.append(c)
  return len(self.v)-1
 def sweep(self,rows):
  for a,b in zip(rows,rows[1:]):
   for k in range(len(a)):
    j=(k+1)%len(a)
    self.f.append([a[k],b[k],b[j],a[j]])
  self.f.extend([rows[0][::-1],rows[-1]])
timber=Part();iron=Part();steel=Part()
def tube(part,points,width,depth=None,n=10,shape=1):
 pts=[V(a) for a in points];rows=[]
 for i,p in enumerate(pts):
  along=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  axis=V((1,0,0)) if abs(along.x)<.95 else V((0,1,0))
  b=along.cross(axis).normalized();a=b.cross(along).normalized()
  r=width[i] if isinstance(width,list) else width
  d=(depth[i] if isinstance(depth,list) else depth) or r
  def f(x):return math.copysign(abs(x)**shape,x)
  rows.append([part.vert(p+a*(r*f(cos(j*2*pi/n)))+b*(d*f(sin(j*2*pi/n))),j/n,i/len(pts),1+.22*abs(sin(j*4*pi/n))) for j in range(n)])
 part.sweep(rows)
def arc(controls,rad,thick,n=24):
 a,b,c,d=map(V,controls)
 def interp(t):return (1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d
 def width(w,i):return w[0]+(w[1]-w[0])*i/n
 tube(iron,[interp(i/n) for i in range(n+1)],[width(rad,i) for i in range(n+1)],[width(thick,i) for i in range(n+1)],12,.57)
def stud(origin,axis,r=.0095):
 axis=V(axis);p=V(origin)
 def piece(offsets,widths,n,part=steel):
  tube(part,[p+axis*x*r for x in offsets],[w*r for w in widths],n=n)
 piece([-.14,.15,.19],[1.36,1.37,1.22],16,iron)
 piece([.17,.33,.47,.55],[1,.97,.65,.21],12)
def plank(idx,point,angle,span,back=False):
 # Rounded slats with separated end grain, eased arrises and individual bolt heads.
 origin=V(point);out=V((0,cos(angle),sin(angle)));side=V((0,-sin(angle),cos(angle)))
 h=.017;w=span/2;bevel=.004
 rows=[];offset=(idx*.213)%1
 for x in [-.914,-.913,-.910,-.888,-.85,-.82,-.804,-.786,-.75,-.65,-.45,-.22,0,.22,.45,.65,.75,.786,.804,.82,.85,.888,.910,.913,.914]:
  row=[]
  edge=max(0,(abs(x)-.910)/.004)
  for k in range(4):
   for j in range(4):
    a=(k+j/3)*pi/2
    v=(h-bevel)*(1 if k in (0,3) else -1)+cos(a)*(bevel-.0027*edge**2)
    u=(w-bevel)*(1 if k<2 else -1)+sin(a)*(bevel-.0027*edge**2)
    p=origin+V((x,0,0))+out*v+side*u
    wear=(1.36 if j in (1,2) else 1)+edge*.21
    row.append(timber.vert(p,offset+u*1.26+v*.57,.353*idx+x*1.13,wear*(1+.11*sin(3.47*idx))))
  rows.append(row)
 timber.sweep(rows)
 for x in [-.817,.817]:
  center=origin+V((x,0,0))
  stud(center+out*h,out)
  tube(steel,[center-out*.047,center-out*.055],.008,n=6)
for i in range(6):
 z=.25-i*.088
 plank(i,(0,.408+.41*(z+.07)**2,z),math.atan(-.82*(z+.07)),.078)
for i in range(3):
 plank(i+6,(0,.624+i*.103,-.22-.032*i),1.267,.083,True)
for sign in [-1,1]:
 x=sign*.817
 # One continuous arch, toe pads and anchor bolts.
 for s in [-1,1]:
  arc([(x,.024,s*.228),(x,.19,s*.195),(x,.332,s*.131),(x,.334,0)],(.013,.018),(.013,.032))
  tube(iron,[(x,-.017,s*.228),(x,.01,s*.228),(x,.018,s*.228),(x,.027,s*.228)],[.035,.036,.033,.018],[.06,.059,.052,.023],12,.41)
  stud((x,.016,s*.266),(0,1,0),.010)
  arc([(x,.22,s*.155),(x,.317,s*.13),(x,.351,s*.207),(x,.377,s*.207)],(.009,.012),(.01,.014),12)
 # Cast cradle and curved upright, plus relief molding on the outer faces.
 arc([(x,.372,-.22),(x,.36,-.044),(x,.361,.128),(x,.428,.286)],(.021,.021),(.021,.018))
 arc([(x,.325,-.12),(x,.43,-.27),(x,.673,-.255),(x,.855,-.335)],(.022,.017),(.023,.015))
 arc([(x,.406,.22),(x,.646,.25),(x,.786,-.172),(x,.614,-.252)],(.015,.016),(.012,.013),40)
 arc([(x+sign*.014,.433,.222),(x+sign*.014,.647,.224),(x+sign*.014,.772,-.165),(x+sign*.014,.614,-.252)],(.003,.003),(.003,.003),32)
 for y,z,r in [(.384,-.196,.05),(.43,.224,.03),(.614,-.247,.033),(.83,-.328,.019),(.325,0,.04)]:
  p=V((x,y,z));direction=V((sign,0,0))
  tube(iron,[p+direction*t for t in [-.023,-.017,.019,.023,.026]],[r*.78,r,r,r*.89,r*.69],n=18)
  stud(p+direction*.025,direction,r*.34)
 # Cross-braces behind the slats and fine longitudinal stays beneath the seat.
 tube(iron,[(x,.62,-.262),(-x,.821,-.331)],.004,.014,n=8,shape=.3)
 tube(iron,[(x,.22,.153),(0,.36,.011)],.007,n=8)
tube(iron,[(-.836,.323,.0),(.836,.323,.0)],.009,n=12)
# Recalculate connected solids, including end caps. Store UVs per vertex.
parts=[];allv=[];allf=[]
for label,part in [('Timber',timber),('Cast iron',iron),('Fasteners',steel)]:
 m=bpy.data.meshes.new(label)
 m.from_pydata(part.v,[],part.f)
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free()
 m.update();m.calc_loop_triangles()
 uv=m.uv_layers.new()
 for loop in m.loops:uv.data[loop.index].uv=part.uv[loop.vertex_index]
 for f in m.polygons:f.use_smooth=True
 ob=bpy.data.objects.new(label,m);bpy.context.collection.objects.link(ob);ob.rotation_euler.x=pi/2
 mat=bpy.data.materials.new(label);mat.diffuse_color={'Timber':(.08,.063,.05,1),'Cast iron':(.028,.03,.029,1),'Fasteners':(.35,.32,.3,1)}[label]
 m.materials.append(mat)
 tri=[list(t.vertices) for t in m.loop_triangles]
 allf.extend([[len(allv)+i for i in f] for f in tri]);allv.extend(part.v)
 parts.append((part,m,tri))
bvh=BVHTree.FromPolygons(allv,allf,all_triangles=True)
samples=48
rays=[]
for k in range(samples):
 t=(k+.5)/samples
 rays.append(V((t**.5*cos(k*2.399963),t**.5*sin(k*2.399963),(1-t)**.5)))
with open('public/assets/formal-bench.bin','wb') as file:
 for part,m,tri in parts:
  print(m.name,len(m.vertices),len(tri),flush=True)
  file.write(struct.pack('<II',len(m.vertices),len(tri)*3))
  attr=m.color_attributes.new(name='Weathering',type='FLOAT_COLOR',domain='POINT')
  for v in m.vertices:
   n=v.normal.copy();rot=n.to_track_quat('Z','Y');p=v.co+n*.00035
   blocked=0
   for ray in rays:
    dist=bvh.ray_cast(p,rot@ray,.54)[3]
    if dist is not None:blocked+=1/(1+dist*7)
   ao=max(.17,1-1.17*blocked/samples)
   shade=part.patina[v.index]*ao
   attr.data[v.index].color=(shade,shade,shade,1)
   file.write(struct.pack('<9f',*v.co,*n,*part.uv[v.index],shade))
  for f in tri:file.write(struct.pack('<3H',*f))
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/Homewood-bench.blend'),compress=True)
