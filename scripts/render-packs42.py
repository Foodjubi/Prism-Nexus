# Original offline render pipeline; no external assets.
import bpy, math, os, random
from mathutils import Vector
from math import sin,cos,pi
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../assets/v42'));os.makedirs(OUT,exist_ok=True)
# Studio setup and faceted cut generator inherited from original V4 render source.
src=open(os.path.join(os.path.dirname(__file__),'render-v4.py')).read().split('for args in [')[0]
exec(src.replace("'../assets/v4'","'../assets/v42'"));scene.cycles.samples=10;scene.cycles.use_denoising=False;scene.render.resolution_x=192;scene.render.resolution_y=192
# A distinct cut for every visual identity; hue contrast maintained for recognition.
gems=[('ruby',8,1,.95,.8,'round',(1,.10,.12),0),('sapphire',8,.9,1.08,.75,'step',(.025,.25,1),pi/8),('emerald',8,.8,1.15,.85,'step',(.025,.77,.24),pi/8),('amethyst',6,1,1,.95,'round',(.65,.07,.95),0),('topaz',10,1,1,.8,'pear',(1,.59,.04),pi/10),('diamond',12,1,1,.85,'round',(.85,.91,1),pi/12),('opal',10,1.02,.92,.6,'pear',(1,.42,.64),0),('alexandrite',10,.9,1.17,.82,'marquise',(.026,.85,.82),0),('scatter',5,1.07,1.07,1.0,'round',(1,.83,.30),pi/2),('quartz',8,.80,1.10,.74,'step',(.60,.62,.65),pi/8),('aquamarine',10,.94,1.06,.78,'round',(.025,.66,.9),pi/10),('jade',8,.95,1.03,.68,'pear',(.015,.42,.26),pi/8),('citrine',10,1.05,1.02,.92,'step',(.91,.42,.018),pi/10),('onyx',8,.95,1.02,.72,'step',(.09,.11,.25),pi/8),('nacre',12,1,1.08,.8,'round',(.78,.70,.85),pi/12),('abyss-scatter',5,1.05,.95,1.05,'round',(.08,.82,.9),0)]
for pack in ['volcanic','snow']:
 for args in gems:
  name,n,x,y,z,shape,c,angle=args
  col=tuple(min(1,v*.86+.13) for v in c) if pack=='snow' else tuple(min(1,v*.75+.06) for v in c)
  obj=gem(name,n,x,y,z,shape,col,angle)
  for i,m in enumerate(obj.data.materials):
   bs=m.node_tree.nodes.get('Principled BSDF')
   if pack=='snow':bs.inputs['Metallic'].default_value=.06;bs.inputs['Transmission Weight'].default_value=.35;bs.inputs['Roughness'].default_value=.16+i*.026;bs.inputs['Coat Weight'].default_value=.7
   else:bs.inputs['Metallic'].default_value=.43;bs.inputs['Transmission Weight'].default_value=.10;bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=.28+i*.22;bs.inputs['Roughness'].default_value=.23
  render(pack+'-'+name);clear_geo()
 # Spherical Plinko ball with chrome and contrasting reflective material.
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=1);o=bpy.context.object
 o.data.materials.append(material(pack+'ball',(0.55,.09,.025) if pack=='volcanic' else (.53,.83,.95),.83,.14));
 for poly in o.data.polygons:poly.use_smooth=True
 render(pack+'-ball');clear_geo()
# Chrome original ball
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=1);o=bpy.context.object;o.data.materials.append(chrome)
for poly in o.data.polygons:poly.use_smooth=True
render('ball');clear_geo()
# Real 3D procedural mountain scenes. Terrain mesh with noise, physically lit rock and snow.
from mathutils.noise import noise_vector,fractal
for pack in ['volcanic','snow']:
 for obj in list(bpy.data.objects):
  if obj.type=='MESH':bpy.data.objects.remove(obj,do_unlink=True)
 scene.render.resolution_x=768;scene.render.resolution_y=1000;scene.cycles.samples=20;scene.render.film_transparent=False;scene.render.image_settings.file_format='JPEG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.quality=87
 scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.105,.028,.018,1) if pack=='volcanic' else (.38,.56,.77,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
 N=145;verts=[];faces=[]
 for j in range(N):
  for i in range(N):
   x=(i/(N-1)-.5)*22;y=(j/(N-1)-.5)*31;ridge=abs(x)*.24+max(0,y)*.15
   f=fractal(Vector((x*.38,y*.26,1.7)),1.0,2.1,4.0);h=ridge+f*(1.9 if pack=='snow' else 1.4)+.48*math.sin(y*.7+x*.25)
   verts.append((x,y,h))
 for j in range(N-1):
  for i in range(N-1):
   a=j*N+i;faces.append((a,a+1,a+N+1,a+N))
 mesh=bpy.data.meshes.new('Terrain');mesh.from_pydata(verts,[],faces);mesh.update();obj=bpy.data.objects.new('Fractured terrain',mesh);bpy.context.collection.objects.link(obj)
 mat=bpy.data.materials.new(pack+'terrain');mat.use_nodes=True;nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=7;noise.inputs['Detail'].default_value=5;noise.inputs['Roughness'].default_value=.78
 ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.24;ramp.color_ramp.elements[1].position=.67
 if pack=='snow':ramp.color_ramp.elements[0].color=(.055,.10,.15,1);ramp.color_ramp.elements[1].color=(.90,.96,1,1);ramp.color_ramp.elements.new(.42).color=(.30,.46,.61,1)
 else:ramp.color_ramp.elements[0].color=(.011,.008,.009,1);ramp.color_ramp.elements[1].color=(.36,.055,.018,1);ramp.color_ramp.elements.new(.46).color=(.045,.019,.016,1)
 nt.links.new(noise.outputs['Fac'],ramp.inputs[0]);nt.links.new(ramp.outputs[0],bs.inputs['Base Color']);bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.65;bump.inputs['Distance'].default_value=.19;nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs[0],bs.inputs['Normal']);bs.inputs['Roughness'].default_value=.82
 if pack=='volcanic':
  vor=nt.nodes.new('ShaderNodeTexVoronoi');vor.feature='DISTANCE_TO_EDGE';vor.inputs['Scale'].default_value=6;em=nt.nodes.new('ShaderNodeValToRGB');em.color_ramp.elements[0].position=.009;em.color_ramp.elements[0].color=(1,.135,.006,1);em.color_ramp.elements[1].position=.035;em.color_ramp.elements[1].color=(0,0,0,1);nt.links.new(vor.outputs['Distance'],em.inputs[0]);nt.links.new(em.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=2.7
 obj.data.materials.append(mat)
 for poly in obj.data.polygons:poly.use_smooth=True
 camera.location=(.1,-13,10);point(camera,(0,3,1));camera.data.type='PERSP';camera.data.lens=25
 bpy.ops.object.light_add(type='SUN',location=(0,0,12));sun=bpy.context.object;sun.rotation_euler=(.7,-.5,-.35);sun.data.energy=2.2 if pack=='snow' else 1.0;sun.data.color=(.78,.9,1) if pack=='snow' else (1,.45,.16)
 scene.render.filepath=os.path.join(OUT,pack+'-landscape.jpg');bpy.ops.render.render(write_still=True);bpy.data.objects.remove(sun,do_unlink=True)
