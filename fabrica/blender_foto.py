# blender -b -P blender_foto.py -- <id> <clipe> <segundos> <saida.png> <lado_px> <amostras> [angulo] [distancia]
import bpy, sys, json, struct, math, os
from mathutils import Vector
ID, CLIPE, T, OUT, LADO, AM, *R = sys.argv[sys.argv.index('--') + 1:]
ANG = math.radians(float(R[0]) if R else -18); DIST = float(R[1]) if len(R) > 1 else 7.6
AQUI = os.path.dirname(os.path.abspath(__file__)); b = open(f'{AQUI}/saida/{ID}.glb', 'rb').read()
n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
# congela a pose pedida
def le(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    f = struct.unpack_from(f"<{a['count'] * k}f", B, v.get('byteOffset', 0) + a.get('byteOffset', 0)); return [f[i:i + k] for i in range(0, len(f), k)]
A = next(a for a in J['animations'] if a['name'] == CLIPE)
for c in A['channels']:
    s = A['samplers'][c['sampler']]; t = le(s['input']); q = le(s['output']); i = min(range(len(t)), key=lambda i: abs(t[i][0] - float(T))); J['nodes'][c['target']['node']][c['target']['path']] = list(q[i])
del J['animations']; js = json.dumps(J).encode(); js += b' ' * (-len(js) % 4); tmp = f'{AQUI}/saida/{ID}.pose-{os.getpid()}.glb'
open(tmp, 'wb').write(struct.pack('<4sIII4s', b'glTF', 2, 28 + len(js) + len(B), len(js), b'JSON') + js + struct.pack('<I4s', len(B), b'BIN\0') + B)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=tmp); os.remove(tmp)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = int(AM); S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.cycles.transparent_max_bounces = 8
S.render.resolution_x = S.render.resolution_y = int(LADO); S.view_settings.view_transform = 'AgX' if os.environ.get('AGX') else 'Standard'
hexa = lambda m: [((int(h, 16) / 255 + .055) / 1.055) ** 2.4 for h in (m[0:2], m[2:4], m[4:6])]
for m in bpy.data.materials:
    if not m.use_nodes: continue
    p = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None); k = m.name.split('_')[0]
    if not p: continue
    if k == 'pele': p.inputs['Subsurface Weight'].default_value = .35; p.inputs['Subsurface Radius'].default_value = (1, .35, .2); p.inputs['Subsurface Scale'].default_value = .08; p.inputs['Roughness'].default_value = .5
    if k == 'olho': p.inputs['Specular IOR Level'].default_value = .25; p.inputs['Roughness'].default_value = .3
    if k == 'blush':
        for l in list(p.inputs['Alpha'].links): f = l.from_socket; N = m.node_tree; x = N.nodes.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = .6; N.links.remove(l); N.links.new(f, x.inputs[0]); N.links.new(x.outputs[0], p.inputs['Alpha'])
    if k in ('couro', 'liso'): p.inputs['Subsurface Weight'].default_value = .08; p.inputs['Subsurface Scale'].default_value = .03
    if k == 'gel':
        N = m.node_tree; g = N.nodes.new('ShaderNodeNewGeometry'); s = N.nodes.new('ShaderNodeSeparateXYZ'); r = N.nodes.new('ShaderNodeMapRange'); c = N.nodes.new('ShaderNodeValToRGB'); r.inputs[1].default_value = 2.72; r.inputs[2].default_value = 3.0
        c.color_ramp.elements[0].color = (1, .42, .005, 1); c.color_ramp.elements[1].color = (1, .06, .002, 1); N.links.new(g.outputs['Position'], s.inputs[0]); N.links.new(s.outputs['Z'], r.inputs[0]); N.links.new(r.outputs[0], c.inputs[0])
        for q in ('Base Color', 'Emission Color'):
            for l in list(p.inputs[q].links): N.links.remove(l)
            N.links.new(c.outputs[0], p.inputs[q])
        p.inputs['Emission Strength'].default_value = .45; p.inputs['Subsurface Weight'].default_value = .5; p.inputs['Subsurface Scale'].default_value = .15; p.inputs['Roughness'].default_value = .12
# pelo de verdade: fios em cada malha felpuda
def fios(o, slot, dens, comp, raio, ralo=False, desc=1.0):
    me = o.data; area = sum(f.area for f in me.polygons if f.material_index == slot); vg = o.vertex_groups.new(name='pelo'); vg.add(sorted({v for f in me.polygons if f.material_index == slot for v in f.vertices}), 1, 'REPLACE')
    mt = me.materials[slot].copy(); mt.name = 'fio_' + me.materials[slot].name; N = mt.node_tree; N.nodes.clear(); out = N.nodes.new('ShaderNodeOutputMaterial'); h = N.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; cor = hexa(me.materials[slot].name.split('_')[1]); i = N.nodes.new('ShaderNodeHairInfo'); rp = N.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*[x * .72 for x in cor], 1); rp.color_ramp.elements[1].color = (*[min(1, x * 1.35) for x in cor], 1); N.links.new(i.outputs['Random'], rp.inputs[0]); N.links.new(rp.outputs[0], h.inputs['Color']); h.inputs['Roughness'].default_value = .5; h.inputs['Radial Roughness'].default_value = .6; N.links.new(h.outputs[0], out.inputs[0]); me.materials.append(mt)
    md = o.modifiers.new('pelo', 'PARTICLE_SYSTEM'); ps = md.particle_system; ps.vertex_group_density = vg.name; c = ps.settings; c.type = 'HAIR'; c.use_advanced_hair = True; c.count = max(60, int(area * dens / (1 if ralo else 12))); c.hair_length = comp; c.hair_step = 3; c.render_step = 3; c.emit_from = 'FACE'; c.use_modifier_stack = False; c.distribution = 'RAND'; c.use_even_distribution = True
    comp /= 4; e = 1 if ralo else .62; c.normal_factor = comp * e; c.factor_random = comp * (.7 if ralo else .22); z = o.matrix_world.to_3x3().inverted() @ Vector((0, 0, -1)); c.object_align_factor = z.normalized() * comp * (0 if ralo else desc)
    if not ralo: c.child_type = 'INTERPOLATED'; c.rendered_child_count = 12; c.child_length = 1; c.clump_factor = .35; c.roughness_1 = .008; c.roughness_1_size = .3; c.roughness_endpoint = .006
    c.root_radius = raio; c.tip_radius = raio * .15; c.radius_scale = 1; c.material = len(me.materials); return c.count
tot = 0
for o in [o for o in S.objects if o.type == 'MESH']:
    for i, m in enumerate(list(o.data.materials)):
        if m.name.startswith('pelo'): tot += fios(o, i, 150000, .042, .0015)
        elif m.name.startswith('trico'): tot += fios(o, i, 22000, .013, .0006, True)
        elif m.name.startswith(('malha', 'punho')): tot += fios(o, i, 20000, .012, .0006, True)
print('fios guia', tot)
# estúdio
bpy.ops.mesh.primitive_plane_add(size=60); ch = bpy.context.object; mc = bpy.data.materials.new('chao'); mc.use_nodes = True; q = mc.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*hexa('a9c3ea'), 1); q.inputs['Roughness'].default_value = .8; ch.data.materials.append(mc); ch.is_shadow_catcher = True
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; NW = W.node_tree; f1 = NW.nodes['Background']; f1.inputs[0].default_value = (1, .95, .9, 1); f1.inputs[1].default_value = .5; f2 = NW.nodes.new('ShaderNodeBackground'); f2.inputs[0].default_value = (*hexa('b2c9ec'), 1); lp = NW.nodes.new('ShaderNodeLightPath'); mx = NW.nodes.new('ShaderNodeMixShader'); NW.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); NW.links.new(f1.outputs[0], mx.inputs[1]); NW.links.new(f2.outputs[0], mx.inputs[2]); NW.links.new(mx.outputs[0], NW.nodes['World Output'].inputs[0])
def luz(p, e, t, c):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; l.color = c; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, 1.4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
luz((3.6, -4.2, 5.2), 480, 2.6, (1, .9, .78)); luz((-4.5, -4, 3), 150, 4, (1, .95, .9)); luz((-1.5, 4.5, 4.5), 260, 2.5, (1, .97, .95))
cam = bpy.data.cameras.new('c'); cam.lens_unit = 'FOV'; cam.angle = math.radians(24); oc = bpy.data.objects.new('c', cam); S.collection.objects.link(oc); S.camera = oc; oc.location = (math.sin(ANG) * DIST, -math.cos(ANG) * DIST, 1.75); oc.rotation_euler = (Vector((0, 0, 1.45)) - oc.location).to_track_quat('-Z', 'Y').to_euler()
S.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True); print('PRONTO', OUT)
