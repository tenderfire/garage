"""Bake the metric atlas parameters to a mesh interchange file for Blender."""

import argparse
import json
from pathlib import Path

import numpy as np

import camp
import engine
from kit import assemblies
import liner
import nose
import roof
import wheels


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.exists():
        raise FileExistsError(args.output)
    for module in (engine, wheels, liner, nose, camp, roof):
        module.build()

    index = []
    arrays = {}
    for assembly in assemblies:
        scene = {'code': assembly['code'], 'parts': []}
        index.append(scene)
        for part in assembly['parts']:
            record = {key: part[key] for key in ('code', 'title', 'note', 'axis', 'ref')}
            key = f'{scene["code"]}_{record["code"]}'
            record.update(key=key, materials=[])
            vertices, faces, materials = [], [], []
            offset = 0
            for xyz, triangles, color in part['meshes']:
                if color not in record['materials']:
                    record['materials'].append(color)
                vertices.append(xyz)
                faces.append(triangles + offset)
                materials.extend([record['materials'].index(color)] * len(triangles))
                offset += len(xyz)
            points = np.vstack(vertices)
            pivot = part['pivot']
            if pivot is None:
                pivot = (points.min(0) + points.max(0)) / 2
            record['pivot_mm'] = np.asarray(pivot).tolist()
            arrays[f'{key}_vertices'] = ((points - pivot) / 1000).astype(np.float32)
            arrays[f'{key}_faces'] = np.vstack(faces).astype(np.int32)
            arrays[f'{key}_materials'] = np.asarray(materials, dtype=np.int32)
            scene['parts'].append(record)
    with args.output.open('xb') as handle:
        np.savez(handle, index=np.array(json.dumps(index)), **arrays)


if __name__ == '__main__':
    main()
