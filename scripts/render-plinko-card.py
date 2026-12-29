import os,bpy,math
from mathutils import Vector
src=open(os.path.join(os.path.dirname(__file__),'render-v4.py')).read().split('for args in [')[0]
exec(src.replace("'../assets/v4'","'../assets/v42'"))
scene.cycles.samples=26;scene.render.resolution_x=540;scene.render.resolution_y=480
camera.location=(4.8,-7,7.8);point(camera,(0,0,.1));camera.data.ortho_scale=7.6
def box(name,loc,scale,mat,bevel=.08):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat);b=o.modifiers.new('Machined edges','BEVEL');b.width=bevel;b.segments=4;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
plate=material('Slate ceramic',(.045,.1,.13),.50,.24);accent=material('Champagne nickel',(.76,.56,.27),.82,.22)
box('Plinko cabinet',(0,0,-.16),(5.5,6.1,.42),chrome,.13);box('Inset plate',(0,0,.09),(5.1,5.75,.12),plate,.11)
for i in range(16):
 for j in range(i+1):
  x=(j-i/2)*.30;y=2.3-i*.30
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.062,location=(x,y,.27));o=bpy.context.object;o.data.materials.append(chrome)
  for p in o.data.polygons:p.use_smooth=True
for i in range(17):box('Result bin',((i-8)*.29,-2.5,.18),(.255,.45,.12),accent if i in (0,16) else silver,.04)
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=.25,location=(.23,1,.48));o=bpy.context.object;o.data.materials.append(accent)
for p in o.data.polygons:p.use_smooth=True
render('plinko-card')
