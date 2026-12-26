"""blender -b --factory-startup --python tools/music_duo.py [-- /path/to/duo.blend]"""
import bpy
import bmesh
from mathutils.bvhtree import BVHTree
import math
import sys
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
ink, cream, yellow, amber = '181524', 'fff9ee', 'ffda25', 'ed8c11'
blue, navy, light = '548fff', '213669', 'ace3ff'
material = bpy.data.materials.new('Paint')
material.use_nodes = True
nodes = material.node_tree.nodes
paint = nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Color'
shader = nodes.get('Principled BSDF')
material.node_tree.links.new(paint.outputs[0], shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value = .58


def xyz(v):
    x, y, z = v
    return Vector((x, -z, y))


def part(name, origin, parent=None):
    global obj
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz(origin)
    return obj


def rings(rows, color, sides=16, smooth=False):
    # Each ring is a centre and two semi-axes in the front-view drawing.
    verts, faces = [], []
    for i, (centre, u, v) in enumerate(rows):
        for j in range(sides):
            a = math.tau*j/sides
            verts.append(xyz(Vector(centre)+u*math.cos(a)+v*math.sin(a)))
            if i:
                k = i*sides+j
                n = i*sides+(j+1)%sides
                faces.append((k-sides,n-sides,n,k))
    faces.extend([tuple(range(sides)), tuple(range(len(verts)-sides,len(verts)))])
    mesh = bpy.data.meshes.new('Form')
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        temp = bpy.data.objects.new('Contour', mesh)
        scene.collection.objects.link(temp)
        mod = temp.modifiers.new('Round silhouette', 'SUBSURF')
        mod.levels = 2
        result = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(temp, do_unlink=True)
        bpy.data.meshes.remove(mesh)
        mesh = result
    rgb = tuple(int(color[i:i+2],16)/255 for i in (0,2,4))
    attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    for item in attr.data:
        item.color_srgb = (*rgb,1)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.from_mesh(mesh)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(obj.data)
    bm.free()
    bpy.data.meshes.remove(mesh)
    if not obj.data.materials:
        obj.data.materials.append(material)


def oval(x,y,z,w,h,d,color,angle=0):
    c,s = math.cos(angle),math.sin(angle)
    u,v = Vector((c,s,0))*w,Vector((-s,c,0))*h
    rows = []
    for i in range(-5,6):
        a = i*math.pi/10
        r = max(.01,math.cos(a))
        rows.append(((x,y,z+d*math.sin(a)),u*r,v*r))
    rings(rows,color,20 if w>5 else 12)


def line(color,*points):
    rows = []
    path = [Vector(p[:3]) for p in points]
    for i, p in enumerate(path):
        t = (path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
        u = t.cross(Vector((0,0,1))).normalized() if not rows else t.cross(rows[-1][2]).normalized()
        r = points[i][3]
        rows.append((p,u*r,u.cross(t)*r))
    rings(rows,color,8,True)


def profile(color,*points):
    rings([((x,(a+b)/2,0),Vector((0,(b-a)/2,0)),Vector((0,0,z))) for x,a,b,z in points],color,12,True)


def loft(color, *rows):
    rings([((x,y,z), Vector((w,0,0)),Vector((0,0,d)))
           for x,y,z,w,d in rows], color, 12, True)


def sculpt(size, color, ratio=.2):
    # Fuse overlapping masses, relax the transitions, then reduce the web mesh.
    old = obj.data
    remesh = obj.modifiers.new('Continuous skin','REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = size
    relax = obj.modifiers.new('Soften joints','SMOOTH')
    relax.factor = .9
    relax.iterations = 10
    reduce = obj.modifiers.new('Mobile','DECIMATE')
    reduce.ratio = ratio
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    obj.modifiers.clear()
    obj.data = mesh
    bpy.data.meshes.remove(old)
    if not mesh.materials:
        mesh.materials.append(material)
    for face in mesh.polygons:
        face.use_smooth = True
    for layer in list(mesh.color_attributes):
        mesh.color_attributes.remove(layer)
    colors = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    for vertex in mesh.vertices:
        x,z,y = vertex.co
        colors.data[vertex.index].color_srgb = (*[int(color[i:i+2],16)/255 for i in (0,2,4)],1)


def surface(mesh):
    return BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])


body = part('Body',(0,0,0))
loft(cream,(-26,-61,0,6,6),(-26,-60,0,14,13),(-25,-48,0,18,16),
     (-22,-33,0,14,13),(-22,-18,0,9,10),(-23,-10,0,6,7),(-23,0,0,6,7))
# Folded haunches flow into two upright hind paws.
for side in [-1,1]:
    x,z = (-4 if side==1 else 1),side*8
    oval(-19,-54,z,22,8,8.5,cream)
    loft(cream,(x-3,-62,z,5,5),(x,-61,z,10,8),(x,-48,z,10,9),
         (x-1,-31,z,8,8),(x-4,-21,z,6,7),(x-6,-21,z,2,3))
sculpt(.69,cream,.15)
# A painted oval follows the curve of the back independently of mesh density.
back = surface(body.data)
part('Spot',(0,0,0),body)
oval(0,-35,0,1,7,10,ink)
for v in obj.data.vertices:
    hit = back.ray_cast((-60,v.co.y,v.co.z),(1,0,0))[0]
    v.co.x = hit.x - .14 - v.co.x*.25
obj.data.update()
for side in [-1,1]:
    part('PawNear' if side==1 else 'PawFar',(0,0,0),body)
    line(cream,(-22,-14,side*6,5),(-22,-19,side*11,7),(-21,-32,side*15,6),
         (-22,-40,side*16,6),(-24,-44,side*17,5))
    for j in range(3):
        oval(-26+j*3.1,-43-1.6*math.sin(j*1.6),17*side,2.7,3.8,4,cream)
    sculpt(.45,cream,.18)
part('Collar',(0,0,0),body)
loft('bc2038',(-23,-13,0,7,7),(-23,-13,0,9,9),(-23,-8,0,9,9),(-23,-8,0,7,7))
part('Tail',(-38,-54,0),body)
line(cream,(0,0,0,4),(-6,-1,0,5),(-12,-1,0,3),(-17,-4,0,.2))

head = part('Head',(-23,-4,2),body)
profile(cream,(-40,25,37,5),(-39,14,50,17),(-28,3,62,26),(-13,2,64,28),
        (0,3,60,26),(10,6,52,24),(28,8,52,23),(42,14,46,16),
        (49,23,37,9),(49,27,34,4))
loft(cream,(0,-9,0,5.6,5.6),(0,0,0,6,6),(-2,6,0,12,12),(-3,15,0,22,18))
sculpt(.95,cream,.14)

# Fit the drawing to the actual cheek so ink stays on the skin at oblique angles.
skin = surface(head.data)


def depth(x,y):
    point = skin.ray_cast((x,-80,y),(0,1,0))[0]
    if point is None:
        raise ValueError((x,y))
    return -point.y


def stroke(*points):
    line(ink,*[(x,y,depth(x,y)+.36,r) for x,y,r in points])


part('Expression',(0,0,0),head)
oval(50,30,1,5.4,6.2,5.6,ink,.12)
oval(52,32,5.9,1,1.4,.48,'535664',.2)
stroke((-1,21,.55),(0,20,1.65),(1,17,1),(4,14,.67),(8,12,.57),(16,12,.55),(21,13,.22))
line(ink,(-2,53,14,.3),(-1,57,12,1.35),(3,59,9,1.3),(6,58,8,.35))
part('Eye',(6,39,depth(6,39)),head)
oval(0,0,0,2.15,4.35,1.65,ink,-.13)
oval(.55,1.25,1.52,.68,1,.4,'e0efff')
part('Lid',(0,0,0),head)
stroke((1,40,.35),(3,37,1.2),(7,36,1.1),(11,39,.5))

for side in [-1,1]:
    part('EarNear' if side==1 else 'EarFar',(-28,43,side*17),head)
    loft('171822',(-2,1,0,2,2),(-2,-2,1*side,8,6),(-2,-17,4*side,13,9),
         (-2,-33,5*side,17,10),(0,-44,5*side,13,8),(3,-47,4*side,4,3))

part('Headphones',(0,0,0),head)
line(navy,(-24,29,-26,3),(-24,63,-21,3.6),(-21,66,0,3.6),(-18,63,21,3.6),(-19,28,32,3.6))
line(blue,(-24,29,-28,2),(-23,65,-21,2.5),(-20,68,0,2.5),(-17,65,22,2.5),(-18,28,34,2.5))
for side in [-1,1]:
    for z,r,d,color in [(29,12,5,ink),(32,10.8,4,'ffcc67'),(34,8.6,4,navy),
                        (36,7.3,3,blue),(38,3,1.5,navy),(39,1.9,1,light)]:
        oval(-21,26,z*side,r,r,d,color)

bird = part('Bird',(43,-58,0),body)
profile(yellow,(-23,31,34,2),(-21,28,38,5),(-13,26,40,7),(-7,24,44,9),
        (2,23,45,10),(10,26,41,7),(12,30,36,3))
loft(yellow,(-1,8,0,4,4),(1,11,0,8,6),(0,18,0,6,5),(-2,23,0,1.5,2),(-1,28,0,3,3))
for i in range(3):
    x = -6+i*5
    line(yellow,(x,39,0,3),(x+2,46,0,2.6),(x-2,52+i,0,1.7),(x-5,52+i,0,.3))
for i in range(3):
    y = 41-i*5
    line(yellow,(6,y-2,0,3),(13,y+1,0,2.3),(17-i,y+1,0,2),(18-i,y-2,0,.7))
line(yellow,(4,12,0,2),(11,14,0,2.5),(18,15,0,5),(19,15,0,4))
sculpt(.45,yellow,.13)
part('Feet',(0,0,0),bird)
for x in (-4,5):
    line('ffbb18',(x,12,0,1.35),(x,6,0,1.4),(x+1,2,0,1.5),(x-8,2,1,1.6))
    oval(x-4,2,1,5,1.45,2,'ffc324')
part('BirdEye',(-7,35,8.3),bird)
oval(0,0,0,1.3,2.55,1,ink,.12)
part('BirdBrow',(-7,35,8.3),bird)
line('7e4813',(1,5,0,.2),(3,2,1,.68),(4,-1,1,.57),(3,-3,1,.35))
part('Wing',(1,18,5),bird)
for i in range(3):
    line('ffbd16',(0,0,0,3),(-4,-2,2,3.6),(-8+i*2,5-i*2,3,1.7))
sculpt(.32,'ffc41a',.26)

# Bake short-range contact shadows into the colours, no runtime shadow maps.
bpy.context.view_layer.update()
verts, faces = [], []
for o in scene.objects:
    if o.name in {'Lid','Eye','Expression','Spot','BirdEye','BirdBrow'}:
        continue
    base = len(verts)
    verts.extend(o.matrix_world @ v.co for v in o.data.vertices)
    faces.extend(tuple(base+i for i in f.vertices) for f in o.data.polygons)
world = BVHTree.FromPolygons(verts,faces)
rays = [Vector((math.cos(i*2.4),math.sin(i*2.4),.28+(i%5)*.32)).normalized()
        for i in range(18)]
for o in scene.objects:
    if o.name not in {'Body','Head','Bird','Wing','PawNear','PawFar','Tail','EarNear','EarFar'}:
        continue
    colors = o.data.color_attributes['Color']
    shades = []
    neighbors = [[] for _ in o.data.vertices]
    for edge in o.data.edges:
        i,j = edge.vertices
        neighbors[i].append(j)
        neighbors[j].append(i)
    for v in o.data.vertices:
        normal = v.normal
        if not normal.length:
            shades.append(1)
            continue
        origin = o.matrix_world @ v.co + normal*.1
        frame = normal.to_track_quat('Z','Y')
        ao = 0
        for direction in rays:
            distance = world.ray_cast(origin, frame @ direction, 8)[3]
            if distance is not None:
                ao += 1-distance/8
        shades.append(1-.8*ao/len(rays))
    for _ in range(2):
        shades = [(2*shade+sum(shades[j] for j in ring))/(2+len(ring))
                  for shade,ring in zip(shades,neighbors)]
    for v,fade in zip(o.data.vertices,shades):
        r,g,b,_ = colors.data[v.index].color
        colors.data[v.index].color = (r*fade,g*fade,b*(.15+.85*fade),1)

for o in scene.objects:
    o.data.color_attributes.active_color_index = 0
    o.data.update()
# The ear tips follow the nod while the roots remain under the headphones.
for name in ['EarNear','EarFar']:
    ear = bpy.data.objects[name]
    ear.shape_key_add(name='Basis')
    swing = ear.shape_key_add(name='Swing')
    swing.slider_min = -1
    for point in swing.data:
        weight = max(0, -point.co.z/46)**2
        point.co.x -= 5*weight
        point.co.z += 1.5*weight
target = Path(__file__).resolve().parents[1]/'public/models/music-duo.glb'
target.parent.mkdir(exist_ok=True,parents=True)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_animations=False,
                         export_vertex_color='MATERIAL', export_materials='EXPORT')
if '--' in sys.argv:
    bpy.data.objects['Lid'].hide_set(True)
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.shading.color_type = 'VERTEX'
            view.overlay.show_overlays = False
            view.region_3d.view_distance = 195
            view.region_3d.view_rotation = (2**-.5,2**-.5,0,0)
            view.region_3d.view_perspective = 'ORTHO'
    bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)
