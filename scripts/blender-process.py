"""Run in a new background Blender process, one PLY per scene."""
import bpy
import bmesh
import sys
from pathlib import Path

args = sys.argv[sys.argv.index('--')+1:]
source = Path(args[0]).resolve()
ratio = float(args[1]) if len(args)>1 else 1.0
if not 0 < ratio <= 1:
    raise ValueError('decimation ratio must be in (0, 1]')
for path in sorted(source.glob('*.ply')) if source.is_dir() else [source]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.ply_import(filepath=str(path), forward_axis='NEGATIVE_Z', up_axis='Y')
    obj = bpy.context.selected_objects[0]
    bpy.context.view_layer.objects.active = obj
    if ratio < 1:
        modifier = obj.modifiers.new('Reduce', 'DECIMATE')
        modifier.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    invalid = sum(not edge.is_manifold for edge in mesh.edges)
    seen = set()
    components = 0
    for vertex in mesh.verts:
        if vertex in seen:
            continue
        components += 1
        stack = [vertex]
        while stack:
            current = stack.pop()
            if current in seen:
                continue
            seen.add(current)
            stack.extend(e.other_vert(current) for e in current.link_edges)
    print(path.name, 'dimensions', tuple(obj.dimensions), 'nonmanifold',invalid,'surface components',components)
    mesh.to_mesh(obj.data)
    mesh.free()
    bpy.ops.object.shade_smooth()
    mat = bpy.data.materials.new('Mineral')
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (0.055, 0.056, 0.06, 1)
    shader.inputs['Metallic'].default_value = 0.05
    shader.inputs['Roughness'].default_value = 0.86
    obj.data.materials.append(mat)
    cavity = path.with_suffix('.cavity')
    if cavity.exists() and ratio == 1:
        import array
        depth = array.array('f', cavity.read_bytes())
        if len(depth) == len(obj.data.vertices):
            core = mat.copy()
            core.name = 'Silver'
            node = core.node_tree.nodes.get('Principled BSDF')
            node.inputs['Metallic'].default_value = 0.97
            node.inputs['Roughness'].default_value = 0.26
            node.inputs['Base Color'].default_value = (0.51,0.55,0.59,1)
            obj.data.materials.append(core)
            for face in obj.data.polygons:
                face.material_index = int(sum(depth[i] for i in face.vertices) > .82)
    bpy.ops.wm.save_as_mainfile(filepath=str(path.with_suffix('.blend')))
    bpy.ops.export_scene.gltf(filepath=str(path.with_suffix('.glb')), export_format='GLB')
