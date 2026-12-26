"""blender -b -t 2 -P tools/lizards.py (из корня проекта)."""
from pathlib import Path
from math import sin, cos, tau, pi
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path.cwd()
black, white = '130f1b', 'fffafa'


def linear(color):
    def channel(i):
        c = int(color[i:i+2], 16) / 255
        return c / 12.92 if c <= .04045 else ((c + .055) / 1.055)**2.4
    return tuple(channel(i) for i in (0, 2, 4)) + (1,)


class Part:
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []

    def sweep(self, rings, sides, sample):
        start = len(self.vertices)
        for i in range(rings + 1):
            for j in range(sides):
                (x, y, z), color = sample(i/rings, tau*j/sides)
                self.vertices.append((x, -z, y))
                self.colors.append(linear(color))
                if i:
                    a = start + (i-1)*sides + j
                    b = start + (i-1)*sides + (j+1) % sides
                    self.faces.append((a, a+sides, b+sides, b))

    def oval(self, x, y, z, w, h, d, color, sides=10):
        self.sweep(sides//2, sides, lambda t, a: (
            (x-w*cos(t*pi), y+h*sin(t*pi)*sin(a), z+d*sin(t*pi)*cos(a)), color))

    def finish(self, name, offset):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.validate()
        mesh.update()
        for face in mesh.polygons:
            face.use_smooth = True
        colors = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for entry, color in zip(colors.data, self.colors):
            entry.color = color
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = offset


def build(index, base, ink, cream):
    dark = index >= 2
    body, tail, head, eyes = Part(), Part(), Part(), Part()

    def sample(t, a, curl):
        if curl:
            # Компактный завиток приподнят над опорой.
            angle = 3.75*t
            x, y, z = .33*sin(angle), .17*t, .29*(cos(angle)-1)
            r = (.098 + (.015 if dark else .068)*sin(pi*t))*(1-t**1.65)
            x += sin(angle)*r*cos(a)
            z += cos(angle)*r*cos(a)
        else:
            x, y, z = -.47 + .91*t, .012*cos(pi*t), .026*sin(t*pi)
            r = .098 + (.052 if dark else .082)*sin(pi*t)
            z += r*cos(a)
        y += r*.8*sin(a)
        if dark:
            mark = -.62 < sin(a) < .24+.09*sin(t*24)
        elif index == 0:
            mark = cos(t*35 + sin(a*4)) + sin(a*8 + sin(t*26)) > .95
        else:
            mark = cos(t*(31 if curl else 16)+.45*sin(a*3)) > -.16
        color = cream if sin(a)<-.65 else ink if mark else base
        return (x, y, z), color

    body.sweep(40, 24, lambda t, a: sample(t, a, False))
    # Сферические суставы закрывают торцы при поворотах головы и хвоста.
    body.oval(.419, -.006, 0, .109, .085, .103, base, 16)
    body.oval(-.407, .018, 0, .133, .107, .112, base, 16)
    tail.sweep(40, 20, lambda t, a: sample(t, a, True))
    head.oval(-.15,.016,0,.26,.164,.205,base,24)
    head.oval(-.29,-.024,0,.172,.104,.158,base,20)
    head.oval(-.236,-.086,0,.218,.065,.16,ink if dark else cream,20)
    for s in (-1, 1):
        head.oval(-.419,.013,s*.072,.016,.013,.014,black)
        head.oval(-.038,.017,s*.188,.036,.023,.009,'542e32' if not dark else black)
        for i in range(4):
            head.oval(-.05-i*.065,.155-i*i*.006,s*(.064+.021*sin(i*4)),.024,.016,.022,ink if not dark else '473444')
        eyes.oval(0,0,s*.169,.083,.086,.051,'ef9538' if dark else 'ffe4ad',18)
        eyes.oval(-.012,0,s*.184,.069,.073,.054,black,18)
        eyes.oval(-.04,.032,s*.226,.02,.02,.012,white)
        eyes.oval(.009,-.022,s*.234,.008,.008,.006,white)
    for part, key, location in [(body,'Body',(0,0,0)), (tail,'Tail',(.42,0,0)),
                                (head,'Head',(-.37,0,.035)), (eyes,'Eyes',(-.59,0,.093))]:
        part.finish(key+str(index), Vector(location)+Vector((0,index*1.35,0)))


for i, palette in enumerate([('efbd53','693c29','ffddba'), ('df853e','39222a','ffddba'),
                             ('272337','ec5325','352338'), ('30263a','ef592c','352338')]):
    build(i, *palette)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Lizards.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/lizards.glb'), export_vertex_color='ACTIVE')
