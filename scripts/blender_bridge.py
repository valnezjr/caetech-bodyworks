"""Conversão intermediária e inspeção real após reimportar o FBX. Sem contrato SDK."""
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils import Matrix, Vector

folder = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(folder / 'Body.glb'))
objects = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
if not objects:
    raise RuntimeError('A entrada não contém carroceria.')
# Cada peça mantém seu objeto; desfazer parentesco preservando a matriz mundial.
world = {obj.name: obj.matrix_world.copy() for obj in objects}
bpy.ops.object.select_all(action='DESELECT')
for obj in objects:
    obj.parent = None
    obj.matrix_world = Matrix.Rotation(math.pi / 2, 4, 'Z') @ world[obj.name]
    obj.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.context.scene.unit_settings.system = 'METRIC'
bpy.context.scene.unit_settings.scale_length = 1.0

def inspect(obj):
    mesh = obj.data
    mesh.calc_loop_triangles()
    coords = [obj.matrix_world @ v.co for v in mesh.vertices]
    lo = [min(v[i] for v in coords) for i in range(3)]
    hi = [max(v[i] for v in coords) for i in range(3)]
    return {
        'vertices': len(mesh.vertices), 'triangles': len(mesh.loop_triangles),
        'boundsMin': lo, 'boundsMax': hi,
        'dimensionsMeters': [hi[i] - lo[i] for i in range(3)],
        'uvChannels': len(mesh.uv_layers),
        'materials': sorted(m.name for m in mesh.materials if m),
        'materialTriangles': {material.name: sum(1 for tri in mesh.loop_triangles if tri.material_index == index)
                              for index, material in enumerate(mesh.materials) if material},
        'origin': list(obj.matrix_world.translation),
        'transformedVertices': coords,
        'uvSamples': [[(coords[loop.vertex_index].copy(), tuple(layer.data[loop.index].uv))
                       for loop in mesh.loops] for layer in mesh.uv_layers],
    }

def inspect_objects(objects):
    records = {obj.name: inspect(obj) for obj in objects}
    points = [point for record in records.values() for point in record['transformedVertices']]
    channels = max(record['uvChannels'] for record in records.values())
    samples = [[sample for record in records.values() if channel < len(record['uvSamples'])
                for sample in record['uvSamples'][channel]] for channel in range(channels)]
    lo = [min(record['boundsMin'][i] for record in records.values()) for i in range(3)]
    hi = [max(record['boundsMax'][i] for record in records.values()) for i in range(3)]
    materials = sorted({name for record in records.values() for name in record['materials']})
    for record in records.values():
        record.pop('transformedVertices')
        record.pop('uvSamples')
    return {'vertices': sum(record['vertices'] for record in records.values()),
            'triangles': sum(record['triangles'] for record in records.values()),
            'boundsMin': lo, 'boundsMax': hi, 'dimensionsMeters': [hi[i]-lo[i] for i in range(3)],
            'uvChannels': channels, 'materials': materials,
            'materialTriangles': {name: sum(record['materialTriangles'].get(name, 0) for record in records.values()) for name in materials},
            'origin': [max(abs(record['origin'][i]) for record in records.values()) for i in range(3)],
            'objects': records, 'transformedVertices': points, 'uvSamples': samples}

before = inspect_objects(objects)
original_points = before.pop('transformedVertices')
original_uv = before.pop('uvSamples')
bpy.ops.export_scene.fbx(
    filepath=str(folder / 'Body.fbx'), use_selection=True, object_types={'MESH'},
    global_scale=1.0, apply_unit_scale=True, apply_scale_options='FBX_SCALE_UNITS',
    axis_forward='-Y', axis_up='Z', use_space_transform=True, bake_space_transform=False,
    add_leaf_bones=False, bake_anim=False, use_custom_props=True,
)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
# Remove os datablocks da entrada para manter os nomes originais dos materiais.
for mesh in list(bpy.data.meshes):
    if mesh.users == 0:
        bpy.data.meshes.remove(mesh)
for material in list(bpy.data.materials):
    if material.users == 0:
        bpy.data.materials.remove(material)
bpy.ops.import_scene.fbx(filepath=str(folder / 'Body.fbx'))
roundtrip_objects = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
if len(roundtrip_objects) != len(objects):
    raise RuntimeError('FBX reimportado não preservou as peças separadas.')
after = inspect_objects(roundtrip_objects)
roundtrip_points = after.pop('transformedVertices')
roundtrip_uv = after.pop('uvSamples')
# FBX pode dividir vértices em costuras; comparar posições geométricas em ambos os sentidos.
from mathutils.kdtree import KDTree
def distance(points, reference):
    tree = KDTree(len(reference))
    for i, point in enumerate(reference):
        tree.insert(point, i)
    tree.balance()
    return max(tree.find(point)[2] for point in points)
maximum_error = max(distance(original_points, roundtrip_points), distance(roundtrip_points, original_points))
def uv_error(samples, reference):
    tree = KDTree(len(reference))
    for i, (point, uv) in enumerate(reference):
        tree.insert(point, i)
    tree.balance()
    return max(min((math.dist(uv, reference[i][1]) for _, i, _ in tree.find_range(point, 0.00001)),
                   default=float('inf')) for point, uv in samples)
maximum_uv_error = max((max(uv_error(a, b), uv_error(b, a))
                        for a, b in zip(original_uv, roundtrip_uv)), default=0.0)
passed = (
    before['objects'].keys() == after['objects'].keys()
    and all(before['objects'][name]['triangles'] == after['objects'][name]['triangles']
            and before['objects'][name]['materials'] == after['objects'][name]['materials']
            and before['objects'][name]['uvChannels'] == after['objects'][name]['uvChannels']
            for name in before['objects'])
    and before['triangles'] == after['triangles']
    and before['uvChannels'] == after['uvChannels']
    and before['materials'] == after['materials']
    and before['materialTriangles'] == after['materialTriangles']
    and maximum_error < 0.00001
    and maximum_uv_error < 0.00001
    and max(abs(v) for v in after['origin']) < 0.00001
)
report = {'blenderVersion': bpy.app.version_string, 'before': before, 'after': after,
          'maximumPositionErrorMeters': maximum_error, 'roundtripPassed': passed,
          'maximumUVError': maximum_uv_error,
          'sdkValidated': False, 'rigging': False}
(folder / 'report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
if not passed:
    raise RuntimeError('Falha ao preservar geometria, UVs, materiais ou origem na ida e volta FBX.')
print('BODYWORKS: FBX reimportado e verificado com sucesso.', flush=True)
