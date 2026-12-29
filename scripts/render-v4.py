import bpy, math, os, random
from mathutils import Vector
from math import sin, cos, pi
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../assets/v4'))
os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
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
def render(name):
 scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
def clear_geo():
 for o in list(bpy.data.objects):
  if o.type=='MESH' or o.type=='CURVE':bpy.data.objects.remove(o,do_unlink=True)
for args in [
 ('quartz',8,.80,1.10,.74,'step',(.60,.62,.65),pi/8),
 ('aquamarine',10,.94,1.06,.78,'round',(.025,.66,.9),pi/10),
 ('jade',8,.95,1.03,.68,'pear',(.015,.42,.26),pi/8),
 ('citrine',10,1.05,1.02,.92,'step',(.91,.42,.018),pi/10),
 ('onyx',8,.95,1.02,.72,'step',(.035,.045,.085),pi/8),
 ('nacre',12,1,1.08,.8,'round',(.78,.70,.85),pi/12)
]:
 obj=gem(*args);render(args[0]);clear_geo()
# Hand-built, original marine figurines. Smooth anatomical volumes, fins, eyes, shell.
camera.location=(.2,-6.8,4.0);point(camera);camera.data.ortho_scale=3.35
def mat(name,c,rough=.23,metal=.08):
 return material(name,c,metal,rough,0,1.42)
black=mat('Eyes',(.012,.018,.024),.08)
ivory=mat('Pale underside',(.83,.88,.84),.34)
def sphere(name,loc,scale,m,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=loc);o=bpy.context.object;o.name=name;o.scale=scale
 if rot:o.rotation_euler=rot
 o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def fin(name,points,m,thick=.09):
 # Rounded triangular fin surface generated from a closed polygon and solidified.
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(points,[],[tuple(range(len(points)))]);mesh.update()
 o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 mod=o.modifiers.new('Thickness','SOLIDIFY');mod.thickness=thick
 mod=o.modifiers.new('Softened edges','BEVEL');mod.width=.065;mod.segments=4
 return o
def tube(name,pts,radius,m, taper=False):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=22;curve.bevel_depth=radius;curve.bevel_resolution=5
 s=curve.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
 for i,(p,pt) in enumerate(zip(s.bezier_points,pts)):p.co=pt;p.handle_left_type='AUTO';p.handle_right_type='AUTO';p.radius=(1-.7*i/max(len(pts)-1,1)) if taper else 1
 o=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def eye(x,y,z,r=.10):
 sphere('Eye',(x,y,z),(r,.06,r),black);sphere('Eye reflection',(x-.027,y-.049,z+.035),(.028,.016,.028),ivory)
blue=mat('Fish blue enamel',(.04,.44,.74));gold=mat('Fish gold',(.9,.48,.06));deep=mat('Blue fins',(.035,.23,.55))
sphere('Fish body',(.0,0,0),(.93,.38,.55),blue);sphere('Fish belly',(.13,-.04,-.20),(.69,.34,.31),ivory)
fin('Tail',[(-.78,0,0),(-1.28,0,.62),(-1.17,0,.08),(-1.28,0,-.52)],gold)
fin('Dorsal',[(-.65,0,.30),(-.22,0,.86),(.38,0,.40)],deep)
sphere('Pectoral',(.05,-.38,-.16),(.38,.07,.17),gold,(0,-.45,0));eye(.57,-.3,.16)
for x in [-.45,-.04,.35]:tube('Gill band',[(x,-.27,.39),(x+.07,-.37,.08),(x-.02,-.26,-.33)],.025,gold)
render('fish');clear_geo()
coral=mat('Seahorse golden coral',(.88,.37,.075));ridge=mat('Seahorse ridges',(.65,.22,.035))
sphere('Seahorse abdomen',(.12,0,-.02),(.38,.28,.59),coral,(0,-.23,0));sphere('Head',(.13,0,.70),(.35,.25,.32),coral)
sphere('Snout',(.46,-.01,.60),(.44,.16,.135),coral,(0,-.28,0));eye(.23,-.24,.78,.092)
tube('Curled prehensile tail',[(.1,0,-.45),(-.15,0,-.80),(-.55,0,-1.02),(-.85,0,-.80),(-.75,0,-.43),(-.43,0,-.48)],.17,coral,True)
fin('Dorsal fan',[(-.2,.01,.28),(-.77,.01,.28),(-.57,.01,-.30),(-.18,.01,-.37)],ridge,.07)
for k in range(6):
 z=.37-k*.16;sphere('Raised ridge',(-.13,-.22,z),(.15,.06,.045),ridge)
render('seahorse');clear_geo()
purple=mat('Octopus plum',(.47,.055,.40));pink=mat('Suction cups',(.79,.33,.52))
sphere('Mantle',(0,0,.38),(.58,.47,.68),purple)
for k in range(8):
 a=2*pi*k/8
 pts=[(.25*cos(a),.25*sin(a),.02),(.65*cos(a),.55*sin(a),-.22),(1.05*cos(a+.12),.88*sin(a+.12),-.48),(1.17*cos(a+.42),.97*sin(a+.42),-.25)]
 tube('Arm '+str(k),pts,.19,purple,True)
 for j in [1,2]:sphere('Cup',(pts[j][0],pts[j][1]-.08,pts[j][2]-.07),(.09,.065,.09),pink)
eye(-.27,-.41,.4,.11);eye(.27,-.41,.4,.11)
render('octopus');clear_geo()
green=mat('Turtle skin',(.115,.40,.22),.28);shell=mat('Turtle shell',(.26,.39,.09),.30);plate=mat('Shell keratin',(.42,.55,.13),.31)
sphere('Body',(0,0,-.13),(.74,.53,.26),green);sphere('Shell',(0,0,.12),(.78,.62,.47),shell)
sphere('Head',(.98,-.02,-.02),(.34,.24,.24),green);eye(1.05,-.20,.06,.07)
for x,y,a in [(.5,-.47,.45),(.5,.47,-.45),(-.46,-.50,-.45),(-.46,.50,.45)]:sphere('Flipper',(x,y,-.19),(.46,.19,.10),green,(0,0,a))
sphere('Tail',(-.88,0,-.17),(.29,.12,.1),green)
for i in range(6):
 a=2*pi*i/6;sphere('Scute',(.45*cos(a),.36*sin(a),.38),(.27,.20,.09),plate,(0,0,a))
sphere('Central scute',(0,0,.52),(.32,.23,.065),plate)
render('turtle');clear_geo()
shark=mat('Shark slate',(.15,.26,.38),.25);sharkFin=mat('Shark blue gray',(.09,.18,.29),.25)
sphere('Shark fusiform body',(0,0,.06),(1.05,.34,.40),shark);sphere('Shark white belly',(.15,-.04,-.17),(.84,.29,.23),ivory)
sphere('Shark snout',(.69,0,.04),(.58,.28,.26),shark)
fin('Shark caudal tail',[(-.8,0,.05),(-1.37,0,.73),(-1.25,0,.09),(-1.46,0,-.4)],sharkFin)
fin('Shark dorsal',[(-.55,0,.30),(-.23,0,.95),(.16,0,.34)],sharkFin)
fin('Shark pectoral',[(.23,-.23,-.01),(-.36,-.94,-.35),(-.32,-.22,-.12)],sharkFin)
eye(.73,-.24,.13,.075)
for i in range(4):tube('Gill slit',[(.25-i*.13,-.31,.10),(.22-i*.13,-.33,-.04),(.15-i*.13,-.30,-.18)],.015,black)
render('shark');clear_geo()
whale=mat('Whale midnight blue',(.065,.24,.43),.27);fluke=mat('Whale fin',(.08,.31,.52),.29)
sphere('Whale body',(.13,0,.05),(1.04,.49,.59),whale);sphere('Whale large head',(.59,0,.03),(.65,.45,.48),whale);sphere('Whale underside',(.43,-.02,-.28),(.78,.40,.23),ivory)
tube('Tail stock',[(-.68,0,.07),(-1.0,0,.19),(-1.14,0,.42)],.20,whale,True)
fin('Left fluke',[(-1.04,0,.39),(-1.47,-.70,.47),(-1.30,-.1,.63),(-1.08,0,.51)],fluke)
fin('Right fluke',[(-1.04,0,.39),(-1.47,.70,.47),(-1.30,.1,.63),(-1.08,0,.51)],fluke)
sphere('Flipper',(.10,-.49,-.18),(.42,.13,.16),fluke,(0,-.45,-.24));eye(.81,-.40,.13,.07)
tube('Mouth',[(.96,-.34,-.16),(.66,-.44,-.21),(.28,-.43,-.22)],.017,black)
for i in range(4):tube('Throat pleat',[(.7,-.34,-.30-i*.02),(.03,-.35,-.32-i*.02)],.012,fluke)
render('whale');clear_geo()
# A distinct spiral shell bonus, metallic aqua and pearlescent.
pearl=mat('Pearlescent silver',(.62,.85,.85),.18,.64)
pts=[]
for i in range(46):
 a=i/45*pi*3.1;r=.15+i/45*.82
 pts.append((r*cos(a),0,r*sin(a)))
tube('Spiral shell',pts,.20,pearl,False);sphere('Pearl',(.02,-.12,.05),(.25,.23,.25),ivory)
render('abyss-scatter');clear_geo()
