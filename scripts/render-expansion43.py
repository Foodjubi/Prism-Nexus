import bpy,math,os
from mathutils import Vector
src=open(os.path.join(os.path.dirname(__file__),'render-v4.py')).read().split('for args in [')[0]
exec(src.replace("'../assets/v4'","'../assets/v43'"))
scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=360;scene.render.resolution_y=360
camera.location=(4,-7,4.8);point(camera,(0,0,.2));camera.data.ortho_scale=4.8
blue=material('Cobalt enamel',(.04,.31,.52),.55,.22);gold=material('Warm brass',(.83,.47,.12),.6,.24);red=material('Coral enamel',(.75,.075,.04),.32,.24);glass=material('Midnight glass',(.032,.16,.24),.4,.09);yellow=material('Golden fluff',(.95,.68,.17),.03,.47);orange=material('Orange feet',(.96,.24,.055),.02,.35);black=material('Eyes',(.015,.018,.02),.1,.2)
def clean():
 for o in list(bpy.data.objects):
  if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
def sphere(name,loc,scale,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=24,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat)
 for p in o.data.polygons:p.use_smooth=True
 return o
def mesh(name,verts,faces,mat):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat);b=o.modifiers.new('Soft manufactured edge','BEVEL');b.width=.035;b.segments=3;return o
# A compact retrofuturist airplane with nacelles, tail and canopy.
clean();sphere('Fuselage',(0,0,0),(.32,1.35,.32),white);sphere('Cockpit',(0,-.55,.24),(.22,.62,.18),glass);sphere('Nose',(0,-1.16,0),(.26,.26,.25),blue)
for side in [-1,1]:
 x=side;mesh('Swept wing',[(0,-.32,0),(x*1.65,.45,0),(x*1.38,.73,0),(0,.43,0),(0,-.32,.10),(x*1.65,.45,.04),(x*1.38,.73,.04),(0,.43,.10)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],blue)
 sphere('Turbine',(x*.75,.25,-.08),(.20,.43,.19),chrome);sphere('Turbine inlet',(x*.75,-.10,-.08),(.15,.09,.13),dark)
 sphere('Rear stabilizer',(x*.45,1.02,.08),(.55,.28,.065),blue)
mesh('Tail',[(0,.55,.18),(0,1.25,.25),(0,1.18,.88),(.08,.55,.18),(.08,1.25,.25),(.08,1.18,.88)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],red)
render('sky-flight')
# Rocket with brushed metal, enamel nose, porthole and three fins.
clean();camera.location=(4,-7,4);point(camera,(0,0,.3));sphere('Rocket hull',(0,0,.15),(.47,.47,1.35),white);sphere('Nose cone',(0,0,.93),(.43,.43,.67),red);sphere('Porthole',(0,-.44,.45),(.24,.09,.25),chrome);sphere('Porthole glass',(0,-.50,.45),(.17,.065,.18),glass)
for i in range(3):
 a=i*math.tau/3;verts=[(.23,-.065,-.25),(.91,-.065,-1.05),(.39,-.065,-.91),(.23,.065,-.25),(.91,.065,-1.05),(.39,.065,-.91)];o=mesh('Rocket fin',verts,[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],blue);o.rotation_euler.z=a
sphere('Nozzle',(0,0,-1.01),(.30,.30,.24),dark);sphere('Hot exhaust',(0,0,-1.25),(.16,.16,.36),gold);render('rocket-rise')
# A distinct stylised 3D chicken with comb, wing, tail, toes and expressive eyes.
clean();camera.location=(4,-7,4.8);point(camera,(0,0,.25));sphere('Chicken body',(0,0,.12),(.75,.56,.67),yellow);sphere('Head',(.44,-.10,.82),(.45,.44,.47),yellow)
for s in [-1,1]:
 sphere('Wing',(-.13,s*.47,.11),(.55,.19,.32),gold);sphere('Eye white',(.56,s*.33,.93),(.16,.105,.17),white);sphere('Eye pupil',(.61,s*.40,.94),(.07,.05,.09),black);sphere('Foot',(.18,s*.24,-.56),(.28,.13,.09),orange);sphere('Leg',(.12,s*.24,-.39),(.08,.08,.23),orange)
for i in range(3):sphere('Comb',(.20+i*.17,-.1,1.23+.06*(i%2)),(.12,.13,.21),red)
mesh('Beak',[(.72,-.34,.71),(.72,.12,.71),(.72,-.12,.91),(1.15,-.12,.76)],[(0,1,2),(0,3,1),(0,2,3),(1,3,2)],orange)
for i in range(3):sphere('Tail feather',(-.62,.12*(i-1),.47+i*.12),(.36,.15,.19),gold)
render('chicken-wheel')
clean();camera.location=(4,-7,4.8);point(camera);camera.data.ortho_scale=2.65
sea=material('Sea glass',(.055,.48,.54),.48,.13,.14)
sphere('Ocean glass sphere',(0,0,0),(1,1,1),sea)
for i in range(3):
 bpy.ops.mesh.primitive_torus_add(major_radius=.91,minor_radius=.025,location=(0,0,0),rotation=(math.pi/2,i*math.pi/3,i*.7));bpy.context.object.data.materials.append(chrome)
render('ocean-ball')
