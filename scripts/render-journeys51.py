"""Re-render the original Foodjubi 3D vehicle models with four enamel/material variants."""
import os
script=os.path.join(os.path.dirname(__file__),'render-expansion43.py')
src=open(script).read().split("clean();camera.location=(4,-7,4.8);point(camera);camera.data.ortho_scale=2.65")[0]
src=src.replace("'../assets/v43'","'../assets/v51'").replace('scene.cycles.samples=24','scene.cycles.samples=32').replace('scene.render.resolution_x=360;scene.render.resolution_y=360','scene.render.resolution_x=256;scene.render.resolution_y=256;scene.render.threads_mode="FIXED";scene.render.threads=4')
# preserve actual geometry; apply distinct camera perspective to the plane (nose projects right/up).
src=src.replace("camera.location=(4,-7,4.8);point(camera,(0,0,.2));camera.data.ortho_scale=4.8","camera.location=(-6,-4,4.8);point(camera,(0,0,.2));camera.data.ortho_scale=4.1")
start=src.index('# A compact retrofuturist airplane')
override="""
raw_render=render
def render(name):
    colors={'standard':((.04,.31,.52),(.75,.075,.04),(.83,.47,.12)), 'volcanic':((.23,.075,.025),(.99,.16,.025),(.95,.45,.04)), 'snow':((.10,.47,.76),(.75,.92,1),(.52,.78,.95)), 'ocean':((.03,.47,.49),(.07,.87,.80),(.17,.61,.58))}
    if name=='sky-flight':
        camera.location=(-6,-4,4.8);point(camera,(0,0,.15))
    elif name=='rocket-rise':
        camera.location=(2,-7,2.4);point(camera,(0,0,.2));camera.data.ortho_scale=4.0
    else:
        camera.location=(3,-7,3.8);point(camera,(0,0,.2));camera.data.ortho_scale=3.0
    for theme,(b,r,g) in colors.items():
        for mat,col in [(blue,b),(red,r),(gold,g)]:
            mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*col,1)
        raw_render(theme+'-'+name)
"""
exec(src[:start]+override+src[start:])
