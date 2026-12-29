import bpy, math, os, random
from mathutils import Vector
from math import sin, cos, pi
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../assets/v3'))
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False
scene.render.resolution_x=320;scene.render.resolution_y=320;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.view_settings.view_transform='AgX';scene.render.engine='CYCLES'
world=bpy.data.worlds.new('Studio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.82,.9,1,1);world.node_tree.nodes['Background'].inputs[1].default_value=.8
def point(obj,target=(0,0,0)):
 obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,energy,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=energy;l.data.shape='DISK';l.data.size=size;l.data.color=color;point(l)
area('Softbox key',(1,-4,6),500,4,(1,.94,.87))
area('Reflection strip',(-4,-1,3),650,2,(.75,.87,1))
area('Back edge',(2,4,4),800,3,(1,1,1))
area('Fill',(-2,3,-2),230,3,(.88,.97,1))
bpy.ops.object.camera_add(location=(3.0,-5.7,6.8));camera=bpy.context.object;point(camera);camera.data.type='ORTHO';camera.data.ortho_scale=3.0;scene.camera=camera
def material(name,color,metal=0,rough=.12,trans=0,ior=1.62):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough;n.inputs['IOR'].default_value=ior
 n.inputs['Transmission Weight'].default_value=trans;n.inputs['Coat Weight'].default_value=.25
 return m
chrome=material('Bright polished silver',(.65,.72,.78),.94,.17)
silver=material('Satin silver',(.68,.72,.76),.82,.27)
dark=material('Dark nickel',(.055,.065,.08),.86,.22)
white=material('White enamel',(.85,.89,.92),.15,.22)
def gem(name,n,rx,ry,z,shape,color,angle):
 # triangulated crown and pavilion; faceted radial geometry with non-circular cuts.
 radii=[(.57,.45*z),(.94,.16*z),(1,.02*z),(.95,-.10*z),(.37,-.63*z)]
 vs=[]
 for ring,(r,h) in enumerate(radii):
  for i in range(n):
   a=2*pi*i/n+angle
   if shape=='step': 
    x=math.copysign(abs(cos(a))**.35,cos(a));y=math.copysign(abs(sin(a))**.35,sin(a))
   elif shape=='pear':
    x=cos(a)*(0.82+.18*sin(a));y=sin(a)
   elif shape=='marquise':
    x=cos(a);y=sin(a)*(0.66+.34*abs(sin(a)))
   else:x=cos(a);y=sin(a)
   aa=a+(.11 if ring in [1,3] else 0)
   vs.append((rx*r*x,ry*r*y,h))
 vs.append((0,0,-.96*z))
 faces=[tuple(range(n-1,-1,-1))]
 for j in range(len(radii)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d=(j+1)*n+i
   if shape=='step' and j in [0,2]:faces.append((a,b,c,d))
   elif (j+i)%2:faces.extend([(a,b,d),(b,c,d)])
   else:faces.extend([(a,b,c),(a,c,d)])
 for i in range(n):faces.append(((len(radii)-1)*n+i,(len(radii)-1)*n+(i+1)%n,len(vs)-1))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],faces);mesh.update();obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
 # normals consistently outward
 bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
 rng=random.Random(name)
 for i in range(7):
  shade=(.58+.42*i/6);c=tuple(min(1,v*shade+(.02 if name=='diamond' else 0)) for v in color)
  m=material(name+str(i),c,.09 if name!='diamond' else .17,.10+i*.014,.58 if name!='diamond' else .76,1.58 if name!='diamond' else 2.4);obj.data.materials.append(m)
 for p in mesh.polygons:p.material_index=rng.randrange(7);p.use_smooth=False
 obj.rotation_euler=(math.radians(8),math.radians(-10),.12)
 return obj
gems=[
 ('ruby',8,1.01,1.09,.77,'round',(.68,.018,.052),pi/8),
 ('sapphire',12,.94,1.1,.78,'round',(.025,.20,.83),pi/12),
 ('emerald',8,.82,1.12,.70,'step',(.025,.62,.20),pi/8),
 ('amethyst',6,1.02,1.03,.82,'round',(.34,.049,.76),pi/6),
 ('topaz',10,.93,1.09,.78,'pear',(.95,.50,.032),pi/10),
 ('diamond',10,1.05,1.05,.86,'round',(.87,.96,1),pi/10),
 ('opal',10,1.01,1.09,.68,'pear',(.98,.33,.53),pi/10),
 ('alexandrite',10,.88,1.14,.79,'marquise',(.02,.64,.65),pi/10),
]
def render(name):
 scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
for args in gems:
 obj=gem(*args);render(args[0]);bpy.data.objects.remove(obj,do_unlink=True)
# Scatter: a polished silver six-point star inside a raised brushed platinum ring.
def meshobj(name,vs,faces,mat):
 m=bpy.data.meshes.new(name);m.from_pydata(vs,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat);return o
def torus(major,minor,mat,z=0):
 bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=16,major_radius=major,minor_radius=minor,location=(0,0,z));o=bpy.context.object;o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 return o
def disc(radius,depth,z,mat):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=radius,depth=depth,location=(0,0,z));o=bpy.context.object;o.data.materials.append(mat);b=o.modifiers.new('Round polished edge','BEVEL');b.width=.045;b.segments=4;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def clear_geo():
 for o in list(bpy.data.objects):
  if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
torus(.9,.095,chrome,.03);torus(.77,.028,dark,.08)
vs=[]
for h in [-.09,.21]:
 for i in range(12):
  r=.70 if i%2==0 else .30;a=i*pi/6+pi/2;vs.append((r*cos(a),r*sin(a),h))
faces=[tuple(range(11,-1,-1)),tuple(range(12,24))]
for i in range(12):faces.append((i,(i+1)%12,(i+1)%12+12,i+12))
o=meshobj('Scatter star',vs,faces,chrome);b=o.modifiers.new('Diamond bevel','BEVEL');b.width=.055;b.segments=3
center=gem('scatter-core',8,.32,.32,.34,'round',(.15,.55,.72),pi/8);center.location.z=.21
render('scatter');clear_geo()
# Circular launch control photographed from above.
camera.location=(0,0,7);point(camera);camera.data.ortho_scale=2.65
disc(1.02,.16,-.075,dark);disc(.98,.18,.015,chrome);disc(.87,.13,.11,silver);torus(.88,.02,chrome,.18)
# Triangular play glyph, bevelled dark metal (a unique rounded spear)
vs=[(-.24,-.38,.19),(-.24,.38,.19),(.43,0,.19),(-.24,-.38,.26),(-.24,.38,.26),(.43,0,.26)]
o=meshobj('Launch emblem',vs,[(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],dark);b=o.modifiers.new('Glyph bevel','BEVEL');b.width=.065;b.segments=4
render('launch');clear_geo()
# White marble slab photographed from above, procedurally veined stone geometry/material
scene.render.film_transparent=False;scene.render.resolution_x=720;scene.render.resolution_y=1200;scene.cycles.samples=48
camera.data.ortho_scale=5.0
bpy.ops.mesh.primitive_plane_add(size=10);pl=bpy.context.object
m=bpy.data.materials.new('Carrara marble');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF');p.inputs['Roughness'].default_value=.4
tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.7;tex.inputs['Detail'].default_value=5;tex.inputs['Roughness'].default_value=.68;tex.inputs['Distortion'].default_value=3.9
wave=n.new('ShaderNodeTexWave');wave.wave_type='BANDS';wave.bands_direction='DIAGONAL';wave.inputs['Scale'].default_value=3.5;wave.inputs['Distortion'].default_value=10;wave.inputs['Detail'].default_value=6;wave.inputs['Detail Scale'].default_value=1.2
ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.0;ramp.color_ramp.elements[0].color=(.42,.46,.49,1);ramp.color_ramp.elements[1].position=.18;ramp.color_ramp.elements[1].color=(.94,.94,.93,1);e=ramp.color_ramp.elements.new(.075);e.color=(.73,.75,.77,1)
l.new(wave.outputs['Color'],ramp.inputs[0]);l.new(ramp.outputs[0],p.inputs['Base Color']);pl.data.materials.append(m)
render('marble')
# Hero studio shot: crystal trio on marble, soft silver reflection
scene.render.resolution_x=720;scene.render.resolution_y=960;scene.cycles.samples=48
camera.location=(3,-6,7);point(camera,(0,0,.35));camera.data.ortho_scale=4.5
for idx,(args,loc,scale) in enumerate([(gems[0],(-1,-.15,.7),.76),(gems[5],(.1,.45,.82),1.08),(gems[7],(.9,-.35,.67),.78)]):
 o=gem(*args);o.location=loc;o.scale=(scale,scale,scale)
render('splash')
