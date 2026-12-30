"""Original 3D cut gemstones and Prism coin, offline sprite renders."""
import bpy, math, os, random
from mathutils import Vector
from math import sin, cos, pi
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../assets/v51'))
os.makedirs(OUT,exist_ok=True)
base=open(os.path.join(os.path.dirname(__file__),'render-v3.py')).read().split('def gem(')[0]
exec(base.replace("'../assets/v3'","'../assets/v51'"))
scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.view_settings.view_transform='Standard';scene.view_settings.exposure=-.50
scene.render.resolution_x=192;scene.render.resolution_y=192
scene.render.threads_mode='FIXED';scene.render.threads=4
camera.location=(.55,-2.5,8);point(camera);camera.data.ortho_scale=2.65
def geometry(name,pts,depth=.7):
    n=len(pts);verts=[]
    for r,z in [(.57,.48*depth),(.91,.18*depth),(1,.015),(.96,-.09),(.36,-.62*depth)]:
        verts.extend([(x*r,y*r,z) for x,y in pts])
    verts.extend([(0,0,.49*depth),(0,0,-.96*depth)])
    faces=[]
    for i in range(n):faces.append((5*n,i,(i+1)%n))
    for k in range(4):
        for i in range(n):
            a=k*n+i;b=k*n+(i+1)%n;c=(k+1)*n+(i+1)%n;d=(k+1)*n+i
            faces.extend([(a,b,c),(a,c,d)] if (i+k)%2 else [(a,b,d),(b,c,d)])
    for i in range(n):faces.append((4*n+i,5*n+1,4*n+(i+1)%n))
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False)
    return o
def polar(n,rx,ry,angle=0):return [(rx*cos(i*2*pi/n+angle),ry*sin(i*2*pi/n+angle)) for i in range(n)]
heart=[(16*sin(t)**3/17,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2)/17) for t in [i*2*pi/24 for i in range(24)]][::-1]
rect=[(x*.78,y*1.10) for x,y in [(-.86,-1),(.86,-1),(.97,-.84),(.97,.84),(.86,1),(-.86,1),(-.97,.84),(-.97,-.84)]]
octagon=[(-.65,-1),(.65,-1),(.95,-.65),(.95,.65),(.65,1),(-.65,1),(-.95,.65),(-.95,-.65)]
pointed=[(0,-1.13),(.67,-.49),(.7,.47),(0,1.14),(-.70,.47),(-.67,-.49)]
star=[((1.09 if i%2==0 else .50)*cos(pi/2+i*pi/5),(1.09 if i%2==0 else .50)*sin(pi/2+i*pi/5)) for i in range(10)]
rhomb=[(0,-1.12),(.85,0),(0,1.12),(-.85,0)]
spec=[('ruby',heart,(.97,.025,.075)),('sapphire',rect,(.025,.22,1)),('emerald',octagon,(.025,.88,.24)),('amethyst',pointed,(.55,.055,1)),('topaz',star,(1,.59,.018)),('diamond',polar(16,1.05,1.05,pi/16),(.9,.98,1)),('opal',polar(18,.76,1.08),(.98,.19,.56)),('alexandrite',rhomb,(.02,.92,.80))]
themes=[('standard',(.0,.0,.0)),('volcanic',(.24,.02,.0)),('snow',(.06,.13,.23)),('ocean',(.01,.20,.18))]
def render(name):
    scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
def clear():
    for o in list(bpy.data.objects):
        if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
for name,pts,col in spec:
    o=geometry(name,pts)
    for theme,tint in themes:
        o.data.materials.clear()
        for i in range(6):
            shade=[.37,.54,.73,.92,1.08,1.30][i]
            c=tuple(min(1,v*shade + tint[q]*(.38 if i%2 else .8)) for q,v in enumerate(col))
            mat=material(name+theme+str(i),c,.18 if name!='diamond' else .08,.09+.025*i,.29 if name!='diamond' else .8,1.58 if name!='diamond' else 2.4)
            if theme=='volcanic' and i in (0,4):
                node=mat.node_tree.nodes.get('Principled BSDF');node.inputs['Emission Color'].default_value=(*c,1);node.inputs['Emission Strength'].default_value=.18
            o.data.materials.append(mat)
        rng=random.Random(name)
        for f in o.data.polygons:f.material_index=rng.randrange(6);f.use_smooth=False
        render(theme+'-'+name)
    clear()
# Coin: metal double ring, prismatic inset, polished raised edges, original shape.
def cylinder(radius,depth,z,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=radius,depth=depth,location=(0,0,z));o=bpy.context.object;o.data.materials.append(mat)
    bevel=o.modifiers.new('Machined rim','BEVEL');bevel.width=.045;bevel.segments=3
    return o
def torus(radius,tube,z,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=12,major_radius=radius,minor_radius=tube,location=(0,0,z));o=bpy.context.object;o.data.materials.append(mat)
    for f in o.data.polygons:f.use_smooth=True
camera.location=(1,-3,8);point(camera);camera.data.ortho_scale=2.52
for theme,tint in themes:
    metal=material(theme+'coin', {'standard':(.82,.56,.14),'volcanic':(.75,.23,.06),'snow':(.62,.85,.98),'ocean':(.09,.63,.54)}[theme],.8,.18)
    edge=material(theme+'rim',(.73,.82,.88),.89,.14)
    cylinder(1,.22,-.08,edge);cylinder(.93,.18,.04,metal);torus(.91,.045,.16,edge);torus(.75,.023,.159,edge)
    o=geometry('Prism mark',[(0,-.58),(.50,.07),(.28,.50),(-.28,.50),(-.5,.07)],.28);o.location.z=.20
    for v in [(.16,.88,.90),(.12,.34,.74),(.89,.99,1),(.32,.68,.88)]:o.data.materials.append(material('Prism facet',v,.27,.12,.17))
    for f in o.data.polygons:f.material_index=f.index%4
    render(theme+'-coin');clear()
