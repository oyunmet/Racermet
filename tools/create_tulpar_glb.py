#!/usr/bin/env python3
"""Build the original, offline-ready TULPAR player car as a glTF 2.0 binary."""

from __future__ import annotations

import json
import math
import os
import struct
import argparse
from dataclasses import dataclass


DEFAULT_OUTPUT = os.path.join("public", "models", "tulpar-coupe.glb")
MODEL_STYLE = "tulpar-prototip"

MODEL_VARIANTS = {
    "tulpar-prototip": (1.00, 1.00, 1.00, "prototype"),
    "supercar": (1.05, 0.88, 1.04, "supercar"),
    "gt": (1.00, 0.96, 1.03, "gt"),
    "rally": (1.02, 1.16, 0.98, "rally"),
    "classic": (0.95, 0.97, 0.94, "classic"),
    "racer-poyraz": (1.04, 0.91, 1.07, "supercar"),
    "racer-mercan": (0.98, 0.98, 1.02, "gt"),
    "racer-kervan": (1.02, 1.11, 0.94, "classic"),
    "racer-zirve": (1.06, 1.18, 0.99, "rally"),
    "racer-peri": (0.94, 1.02, 0.96, "classic"),
    "racer-kuzgun": (1.08, 0.86, 1.06, "supercar"),
    "racer-simsek": (0.97, 0.95, 1.08, "gt"),
}


@dataclass
class Mesh:
    name: str
    positions: list[tuple[float, float, float]]
    indices: list[int]
    material: int
    translation: tuple[float, float, float] = (0.0, 0.0, 0.0)
    parent: int | None = None
    colors: list[tuple[float, float, float]] | None = None


MATERIALS = [
    {"name": "TULPAR Deep Teal Paint", "baseColorFactor": [0.025, 0.36, 0.40, 1], "metallicFactor": 0.86, "roughnessFactor": 0.22},
    {"name": "Smoked Sapphire Glass", "baseColorFactor": [0.035, 0.095, 0.13, 1], "metallicFactor": 0.42, "roughnessFactor": 0.12},
    {"name": "Forged Trim · Vertex Colors", "baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0.58, "roughnessFactor": 0.38, "emissiveFactor": [0.08, 0.035, 0.012]},
    {"name": "Brake lamps", "baseColorFactor": [0.88, 0.018, 0.02, 1], "metallicFactor": 0.08, "roughnessFactor": 0.2, "emissiveFactor": [0.8, 0.008, 0.006]},
]

SOURCE_MATERIAL_COLORS = [
    [0.025, 0.36, 0.40],
    [0.025, 0.035, 0.052],
    [0.035, 0.095, 0.13],
    [0.56, 0.63, 0.69],
    [0.012, 0.016, 0.02],
    [1.0, 0.88, 0.63],
    [0.86, 0.025, 0.035],
    [0.67, 0.43, 0.19],
    [0.07, 0.09, 0.12],
    [0.88, 0.018, 0.02],
]

MESHES: list[Mesh] = []
NODES: list[dict] = []


def add_node(name: str, translation=(0.0, 0.0, 0.0), parent: int | None = None) -> int:
    node = {"name": name, "translation": list(translation), "children": []}
    index = len(NODES)
    NODES.append(node)
    if parent is None:
        NODES[0]["children"].append(index)
    else:
        NODES[parent]["children"].append(index)
    return index


def add_mesh(name, positions, indices, material, translation=(0.0, 0.0, 0.0), parent=None):
    if not positions or not indices:
        raise ValueError(f"{name} has no geometry")
    MESHES.append(Mesh(name, positions, indices, material, translation, parent))


def box(size: tuple[float, float, float]) -> tuple[list[tuple[float, float, float]], list[int]]:
    sx, sy, sz = (part / 2 for part in size)
    vertices = [
        (-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz),
    ]
    faces = [
        (0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7),
        (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5),
        (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7),
    ]
    return vertices, [index for face in faces for index in face]


def add_box(name, size, material, center, parent=None, rotation_x=0.0, rotation_y=0.0, rotation_z=0.0):
    vertices, indices = box(size)
    cx, cy, cz = center
    sx, cxn = math.sin(rotation_x), math.cos(rotation_x)
    sy, cyn = math.sin(rotation_y), math.cos(rotation_y)
    sz, czn = math.sin(rotation_z), math.cos(rotation_z)
    transformed = []
    for x, y, z in vertices:
        y, z = y * cxn - z * sx, y * sx + z * cxn
        x, z = x * cyn + z * sy, -x * sy + z * cyn
        x, y = x * czn - y * sz, x * sz + y * czn
        transformed.append((x + cx, y + cy, z + cz))
    add_mesh(name, transformed, indices, material, parent=parent)


def add_lathed_cylinder(name, radius, depth, segments, material, center, parent=None):
    positions = []
    for x in (-depth / 2, depth / 2):
        for segment in range(segments):
            angle = 2 * math.pi * segment / segments
            positions.append((x, radius * math.cos(angle), radius * math.sin(angle)))
    indices = []
    for segment in range(segments):
        next_segment = (segment + 1) % segments
        a, b = segment, next_segment
        c, d = segments + next_segment, segments + segment
        indices.extend((a, b, c, a, c, d))
    left_center, right_center = len(positions), len(positions) + 1
    positions.extend(((-depth / 2, 0, 0), (depth / 2, 0, 0)))
    for segment in range(segments):
        next_segment = (segment + 1) % segments
        indices.extend((left_center, next_segment, segment))
        indices.extend((right_center, segments + segment, segments + next_segment))
    add_mesh(name, positions, indices, material, translation=center, parent=parent)


def torus_x(radius, tube, segments=56, sides=16):
    positions = []
    indices = []
    for segment in range(segments):
        around = 2 * math.pi * segment / segments
        for side in range(sides):
            cross = 2 * math.pi * side / sides
            radial = radius + tube * math.cos(cross)
            positions.append((tube * math.sin(cross), radial * math.cos(around), radial * math.sin(around)))
    for segment in range(segments):
        next_segment = (segment + 1) % segments
        for side in range(sides):
            next_side = (side + 1) % sides
            a = segment * sides + side
            b = next_segment * sides + side
            c = next_segment * sides + next_side
            d = segment * sides + next_side
            indices.extend((a, b, d, b, c, d))
    return positions, indices


def add_body():
    # A dense, closed cross-section loft with an extended nose, shoulder haunches,
    # gently pinched cabin and a low, wide rear deck.
    sections = [
        (-2.16, 0.56, 0.38, 0.35),
        (-2.04, 0.71, 0.42, 0.37),
        (-1.83, 0.84, 0.51, 0.43),
        (-1.50, 0.94, 0.64, 0.51),
        (-1.12, 0.98, 0.73, 0.56),
        (-0.70, 0.97, 0.77, 0.58),
        (-0.22, 0.96, 0.78, 0.58),
        (0.34, 0.96, 0.77, 0.57),
        (0.84, 0.94, 0.72, 0.54),
        (1.24, 0.90, 0.66, 0.50),
        (1.63, 0.84, 0.59, 0.45),
        (1.92, 0.70, 0.52, 0.39),
        (2.06, 0.52, 0.45, 0.33),
    ]
    ring = [
        (0.00, 0.00), (0.78, 0.00), (0.96, 0.12), (1.00, 0.39),
        (0.89, 0.62), (0.62, 0.84), (0.35, 0.98), (0.00, 1.00),
        (-0.35, 0.98), (-0.62, 0.84), (-0.89, 0.62), (-1.00, 0.39),
        (-0.96, 0.12), (-0.78, 0.00),
    ]
    positions = []
    for z, width, roof, shoulder in sections:
        for x_factor, y_factor in ring:
            if y_factor == 0:
                y = 0.27 + (0.04 * (1 - abs(x_factor)))
            elif y_factor <= 0.39:
                y = 0.31 + (y_factor / 0.39) * (shoulder - 0.31)
            else:
                y = shoulder + ((y_factor - 0.39) / 0.61) * (roof - shoulder)
            positions.append((x_factor * width, y, z))
    ring_size = len(ring)
    indices = []
    for section in range(len(sections) - 1):
        for point in range(ring_size):
            nxt = (point + 1) % ring_size
            a = section * ring_size + point
            b = section * ring_size + nxt
            c = (section + 1) * ring_size + nxt
            d = (section + 1) * ring_size + point
            indices.extend((a, b, d, b, c, d))
    start_center = len(positions)
    positions.append((0, 0.43, sections[0][0]))
    for point in range(ring_size):
        indices.extend((start_center, (point + 1) % ring_size, point))
    end = (len(sections) - 1) * ring_size
    end_center = len(positions)
    positions.append((0, 0.40, sections[-1][0]))
    for point in range(ring_size):
        indices.extend((end_center, end + point, end + (point + 1) % ring_size))
    add_mesh("Sculpted monocoque body", positions, indices, 0)


def add_canopy():
    sections = [
        (-1.12, 0.62, 0.79, 0.86),
        (-0.81, 0.57, 0.88, 1.16),
        (-0.32, 0.51, 0.91, 1.32),
        (0.35, 0.51, 0.89, 1.30),
        (0.88, 0.57, 0.82, 1.10),
        (1.20, 0.62, 0.72, 0.83),
    ]
    ring = [(-1, 0), (-0.96, 0.38), (-0.76, 0.8), (-0.42, 1), (0.42, 1), (0.76, 0.8), (0.96, 0.38), (1, 0)]
    positions = []
    for z, width, base, top in sections:
        for x_factor, y_factor in ring:
            if y_factor == 0:
                y = base
            else:
                y = base + (top - base) * y_factor
            positions.append((x_factor * width, y, z))
    indices = []
    width = len(ring)
    for section in range(len(sections) - 1):
        for point in range(width - 1):
            a = section * width + point
            b = a + 1
            c = (section + 1) * width + point + 1
            d = (section + 1) * width + point
            indices.extend((a, b, d, b, c, d))
    add_mesh("Panoramic smoked-glass canopy", positions, indices, 2)


def add_wheels():
    for axle, z in (("front", -1.23), ("rear", 1.25)):
        for side, x in (("left", -0.91), ("right", 0.91)):
            wheel = add_node(f"Wheel_{axle}_{side}", (x, 0.38, z))
            tire, tire_indices = torus_x(0.30, 0.082, 64, 18)
            add_mesh("Sculpted performance tire", tire, tire_indices, 4, parent=wheel)
            add_lathed_cylinder("Forged alloy rim", 0.219, 0.145, 40, 3, (0, 0, 0), wheel)
            add_lathed_cylinder("Vented brake rotor", 0.158, 0.154, 40, 8, (0.006, 0, 0), wheel)
            add_lathed_cylinder("Champagne wheel hub", 0.072, 0.17, 24, 7, (0, 0, 0), wheel)
            for spoke in range(10):
                angle = 2 * math.pi * spoke / 10
                add_box(
                    "Ten-spoke forged alloy detail",
                    (0.045, 0.19, 0.035),
                    3,
                    (0, 0.095 * math.cos(angle), 0.095 * math.sin(angle)),
                    parent=wheel,
                    rotation_x=angle,
                )


def build():
    NODES.append({"name": f"TULPAR {MODEL_STYLE} · Scene Root", "children": []})
    add_body()
    add_canopy()
    add_wheels()

    # Front splitter and sculpted aero pieces.
    add_box("Floating carbon front splitter", (1.72, 0.09, 0.30), 1, (0, 0.265, -2.07))
    add_box("Champagne splitter edge", (1.55, 0.024, 0.055), 7, (0, 0.224, -2.19))
    for side in (-1, 1):
        add_box("Front dive plane", (0.12, 0.16, 0.30), 1, (side * 0.81, 0.34, -1.91), rotation_y=side * 0.12)
        add_box("Floating side skirt", (0.16, 0.13, 2.06), 1, (side * 0.91, 0.30, 0.03))
        add_box("Brushed sill pinstripe", (0.028, 0.025, 1.68), 7, (side * 0.983, 0.29, 0.1))
        add_box("LED headlight blade", (0.38, 0.10, 0.035), 5, (side * 0.57, 0.56, -2.10), rotation_y=side * 0.16)
        add_box("Rear OLED tail lamp", (0.49, 0.105, 0.04), 9, (side * 0.50, 0.57, 2.02), rotation_y=-side * 0.13)
        add_box("Aerodynamic mirror", (0.21, 0.10, 0.20), 0, (side * 1.02, 0.92, -0.76), rotation_y=side * 0.2)
        add_box("Mirror pedestal", (0.055, 0.21, 0.08), 7, (side * 0.91, 0.83, -0.78), rotation_z=side * 0.14)
        add_box("Front wheel arch vent", (0.035, 0.12, 0.49), 1, (side * 0.955, 0.56, -1.22))

    # Hood power channels and the TULPAR champagne signature stripe.
    for side in (-1, 1):
        add_box("Hood relief channel", (0.035, 0.018, 0.72), 8, (side * 0.52, 0.69, -1.44), rotation_x=-0.05)
    add_box("Centerline hand-finished stripe", (0.095, 0.018, 1.02), 7, (0, 0.743, -1.46), rotation_x=-0.07)
    add_box("Lower front grille", (0.82, 0.16, 0.045), 1, (0, 0.39, -2.10))
    for index in range(9):
        x = -0.34 + index * 0.085
        add_box("Grille fin", (0.016, 0.10, 0.025), 7, (x, 0.39, -2.13))

    # Rear diffuser, twin exhaust tips and style-specific rear aero.
    add_box("Rear diffuser", (1.65, 0.15, 0.42), 1, (0, 0.255, 1.94))
    wing_height = 1.12 if MODEL_STYLE in ("rally", "racer-zirve") else 0.98 if MODEL_STYLE == "classic" else 1.08
    wing_width = 1.78 if MODEL_STYLE in ("classic", "gt", "racer-mercan", "racer-simsek") else 1.95
    add_box("Rear wing carbon plane", (wing_width, 0.08, 0.29), 1, (0, wing_height, 1.67))
    add_box("Rear wing champagne lip", (wing_width * 0.93, 0.025, 0.07), 7, (0, wing_height + 0.02, 1.81))
    support_height = wing_height - 0.21
    for side in (-1, 1):
        add_box("Swan-neck wing support", (0.055, 0.42, 0.08), 3, (side * 0.54, support_height, 1.59), rotation_z=side * 0.09)
        add_lathed_cylinder("Titanium exhaust", 0.075, 0.22, 24, 7, (side * 0.48, 0.31, 2.03))
        add_box("Rear diffuser strake", (0.055, 0.17, 0.31), 8, (side * 0.60, 0.20, 1.93))

    if MODEL_STYLE in ("rally", "racer-zirve", "racer-kervan"):
        add_box("Rally roof lamp bar", (1.25, 0.10, 0.16), 3, (0, 1.36, -0.1))
        for lamp in range(5):
            x = (lamp - 2) * 0.22
            add_lathed_cylinder("Rally auxiliary LED", 0.065, 0.08, 16, 5, (x, 1.34, -0.12))
        for side in (-1, 1):
            add_box("Rally wheel arch flare", (0.14, 0.10, 0.95), 1, (side * 0.95, 0.54, -1.22))
            add_box("Rally roof rail", (0.06, 0.08, 1.35), 3, (side * 0.45, 1.34, 0.1))
    elif MODEL_STYLE in ("classic", "racer-peri"):
        for side in (-1, 1):
            add_lathed_cylinder("Classic round headlamp", 0.135, 0.06, 24, 5, (side * 0.55, 0.57, -2.12))
            add_box("Classic chrome bumper", (0.46, 0.08, 0.11), 3, (side * 0.52, 0.34, -2.14))
        add_box("Classic rear bumper", (1.55, 0.10, 0.12), 3, (0, 0.33, 2.08))
    elif MODEL_STYLE in ("supercar", "racer-poyraz", "racer-kuzgun"):
        for side in (-1, 1):
            add_box("Supercar side intake", (0.055, 0.20, 0.64), 1, (side * 0.91, 0.63, 0.55))
        add_box("Supercar dorsal vent", (0.25, 0.035, 0.58), 1, (0, 0.72, 0.22))
    else:
        add_box("GT fastback deck lip", (1.45, 0.09, 0.14), 1, (0, 0.84, 1.60))
        add_box("GT lower grille", (0.66, 0.12, 0.045), 1, (0, 0.39, -2.10))

    # Small sponsor-free track markings and a sculpted roof antenna.
    add_box("Roof sharkfin antenna", (0.055, 0.18, 0.27), 1, (0, 1.31, 0.10), rotation_x=-0.2)
    add_box("Door championship accent", (0.028, 0.035, 0.42), 7, (0.968, 0.61, 0.18), rotation_y=0.05)
    add_box("Rear fender vent", (0.035, 0.12, 0.41), 1, (0.914, 0.57, 1.14))
    add_box("Front number plate", (0.54, 0.10, 0.035), 1, (0, 0.315, -2.125))


def apply_style_dimensions():
    width_scale, height_scale, length_scale, _ = MODEL_VARIANTS[MODEL_STYLE]
    for mesh in MESHES:
        mesh.positions = [
            (x * width_scale, y * height_scale, z * length_scale)
            for x, y, z in mesh.positions
        ]
        tx, ty, tz = mesh.translation
        mesh.translation = (tx * width_scale, ty * height_scale, tz * length_scale)
    for node in NODES:
        if "translation" in node:
            x, y, z = node["translation"]
            node["translation"] = [
                x * width_scale,
                y * height_scale,
                z * length_scale,
            ]


def merge_static_meshes():
    merged: dict[tuple[int, int | None], Mesh] = {}
    for mesh in MESHES:
        target_material = (
            0 if mesh.material == 0 else
            1 if mesh.material == 2 else
            3 if mesh.material == 9 else
            2
        )
        key = (target_material, mesh.parent)
        tx, ty, tz = mesh.translation
        translated_positions = [(x + tx, y + ty, z + tz) for x, y, z in mesh.positions]
        vertex_color = None
        if target_material == 2:
            rgb = SOURCE_MATERIAL_COLORS[mesh.material]
            vertex_color = [(rgb[0], rgb[1], rgb[2])] * len(mesh.positions)
        target = merged.get(key)
        if target is None:
            label = ["Paint shell", "Smoked glass", "Precision trim", "Brake lamps"][target_material]
            merged[key] = Mesh(label, translated_positions, list(mesh.indices), target_material, parent=mesh.parent, colors=vertex_color)
            continue
        offset = len(target.positions)
        target.positions.extend(translated_positions)
        target.indices.extend(index + offset for index in mesh.indices)
        if target.colors is not None and vertex_color is not None:
            target.colors.extend(vertex_color)
    MESHES[:] = list(merged.values())


def pack_glb(output_path: str):
    build()
    apply_style_dimensions()
    merge_static_meshes()
    binary = bytearray()
    buffer_views = []
    accessors = []
    mesh_defs = []
    node_defs = [dict(node) for node in NODES]

    def append_buffer(data: bytes, target=None):
        while len(binary) % 4:
            binary.append(0)
        offset = len(binary)
        binary.extend(data)
        view = {"buffer": 0, "byteOffset": offset, "byteLength": len(data)}
        if target:
            view["target"] = target
        buffer_views.append(view)
        return len(buffer_views) - 1

    def add_accessor(view, component_type, count, accessor_type, minimum=None, maximum=None):
        accessor = {
            "bufferView": view,
            "componentType": component_type,
            "count": count,
            "type": accessor_type,
        }
        if minimum is not None:
            accessor["min"] = minimum
        if maximum is not None:
            accessor["max"] = maximum
        accessors.append(accessor)
        return len(accessors) - 1

    for mesh in MESHES:
        flat_positions = [component for vertex in mesh.positions for component in vertex]
        pos_bytes = struct.pack(f"<{len(flat_positions)}f", *flat_positions)
        pos_view = append_buffer(pos_bytes, 34962)
        mins = [min(vertex[axis] for vertex in mesh.positions) for axis in range(3)]
        maxs = [max(vertex[axis] for vertex in mesh.positions) for axis in range(3)]
        pos_accessor = add_accessor(pos_view, 5126, len(mesh.positions), "VEC3", mins, maxs)

        accum = [[0.0, 0.0, 0.0] for _ in mesh.positions]
        for offset in range(0, len(mesh.indices), 3):
            ia, ib, ic = mesh.indices[offset:offset + 3]
            a, b, c = mesh.positions[ia], mesh.positions[ib], mesh.positions[ic]
            ab = (b[0] - a[0], b[1] - a[1], b[2] - a[2])
            ac = (c[0] - a[0], c[1] - a[1], c[2] - a[2])
            normal = (
                ab[1] * ac[2] - ab[2] * ac[1],
                ab[2] * ac[0] - ab[0] * ac[2],
                ab[0] * ac[1] - ab[1] * ac[0],
            )
            for vertex in (ia, ib, ic):
                for axis in range(3):
                    accum[vertex][axis] += normal[axis]
        normals = []
        for nx, ny, nz in accum:
            length = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
            normals.extend((nx / length, ny / length, nz / length))
        norm_view = append_buffer(struct.pack(f"<{len(normals)}f", *normals), 34962)
        norm_accessor = add_accessor(norm_view, 5126, len(mesh.positions), "VEC3")
        attributes = {"POSITION": pos_accessor, "NORMAL": norm_accessor}
        if mesh.colors is not None:
            flat_colors = [component for vertex in mesh.colors for component in vertex]
            color_view = append_buffer(struct.pack(f"<{len(flat_colors)}f", *flat_colors), 34962)
            attributes["COLOR_0"] = add_accessor(color_view, 5126, len(mesh.colors), "VEC3")

        max_index = max(mesh.indices)
        if max_index <= 65535:
            index_bytes = struct.pack(f"<{len(mesh.indices)}H", *mesh.indices)
            index_component = 5123
        else:
            index_bytes = struct.pack(f"<{len(mesh.indices)}I", *mesh.indices)
            index_component = 5125
        index_view = append_buffer(index_bytes, 34963)
        index_accessor = add_accessor(index_view, index_component, len(mesh.indices), "SCALAR")
        mesh_defs.append({
            "name": mesh.name,
            "primitives": [{
                "attributes": attributes,
                "indices": index_accessor,
                "material": mesh.material,
            }],
        })
        node = {
            "name": mesh.name,
            "mesh": len(mesh_defs) - 1,
        }
        if mesh.translation != (0.0, 0.0, 0.0):
            node["translation"] = list(mesh.translation)
        node_index = len(node_defs)
        node_defs.append(node)
        if mesh.parent is None:
            node_defs[0]["children"].append(node_index)
        else:
            node_defs[mesh.parent]["children"].append(node_index)

    gltf = {
        "asset": {"version": "2.0", "generator": "TULPAR procedural GLB builder"},
        "scene": 0,
        "scenes": [{"name": "TULPAR GT-R · Studio Asset", "nodes": [0]}],
        "nodes": node_defs,
        "meshes": mesh_defs,
        "materials": [
            {
                "name": material["name"],
                "pbrMetallicRoughness": {
                    "baseColorFactor": material["baseColorFactor"],
                    "metallicFactor": material["metallicFactor"],
                    "roughnessFactor": material["roughnessFactor"],
                },
                "emissiveFactor": material.get("emissiveFactor", [0, 0, 0]),
                "doubleSided": True,
            }
            for material in MATERIALS
        ],
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(binary)}],
    }
    json_chunk = json.dumps(gltf, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    while len(json_chunk) % 4:
        json_chunk += b" "
    while len(binary) % 4:
        binary.append(0)
    total_length = 12 + 8 + len(json_chunk) + 8 + len(binary)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "wb") as output:
        output.write(struct.pack("<4sII", b"glTF", 2, total_length))
        output.write(struct.pack("<II", len(json_chunk), 0x4E4F534A))
        output.write(json_chunk)
        output.write(struct.pack("<II", len(binary), 0x004E4942))
        output.write(binary)
    triangle_count = sum(len(mesh.indices) // 3 for mesh in MESHES)
    if total_length > 1_500_000 or triangle_count > 60_000:
        raise ValueError(
            f"{MODEL_STYLE} exceeds the model budget: "
            f"{total_length:,} bytes, {triangle_count:,} triangles"
        )
    print(
        f"Created {output_path}: {total_length:,} bytes, "
        f"{triangle_count:,} triangles, {len(MESHES)} meshes, {len(node_defs)} nodes"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build original TULPAR GLB vehicle models.")
    parser.add_argument(
        "--style",
        choices=tuple(MODEL_VARIANTS),
        default="tulpar-prototip",
        help="vehicle body profile to generate",
    )
    parser.add_argument("--output", default=DEFAULT_OUTPUT, help="output GLB file path")
    arguments = parser.parse_args()
    MODEL_STYLE = arguments.style
    pack_glb(arguments.output)
