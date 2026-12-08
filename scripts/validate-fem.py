"""Independent NumPy/SciPy assembly and eigenvalue check of the browser FEM.

Optional development tool: Python 3, numpy and scipy. No Python at app runtime.
Run with --write to regenerate the small regression reference fixture.
"""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
import scipy
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import eigsh

ROOT = Path(__file__).resolve().parents[1]
CASES = [
    {"id": "rectangle", "room": {"length": 5, "width": 4, "height": 2.6}},
    {"id": "two-axis-slope", "room": {"length": 5, "width": 4, "height": 2.6,
                                      "ceiling": {"riseX": .4, "riseY": .8}}},
    {"id": "l-shaped-sloped", "room": {"length": 5, "width": 4, "height": 2.6,
                                       "ceiling": {"riseX": -.3, "riseY": .7},
                                       "outline": [{"x": x, "y": y, "id": f"v{i}",
                                                    "wallId": f"wall{i}", "name": f"Wall {i + 1}"}
                                                   for i, (x, y) in enumerate(
                                                       [(-2, 0), (2, 0), (2, 3), (0, 3), (0, 5), (-2, 5)])]}},
    {"id": "gable-roof", "room": {"length": 5, "width": 4, "height": 2.2,
                                    "ceiling": {"type": "pitched", "axis": "length", "ridgeHeight": 3.2,
                                                "ridgeOffset": .25, "hipStart": 0, "hipEnd": 0}}},
    {"id": "hip-roof", "room": {"length": 5, "width": 4, "height": 2.2,
                                  "ceiling": {"type": "pitched", "axis": "length", "ridgeHeight": 3.2,
                                              "ridgeOffset": .25, "hipStart": 1, "hipEnd": 1.5}}}
]
parser = argparse.ArgumentParser()
parser.add_argument("--write", action="store_true")
args = parser.parse_args()
records = []
for case in CASES:
    script = """
import {solveRoomModes} from './dist/fem-solver.js';
const c=JSON.parse(process.argv[1]),r=solveRoomModes(c.room,{meshSize:.6,maxModes:24,upper:200});
console.log(JSON.stringify({nodes:Array.from(r.mesh.nodes),tetra:Array.from(r.mesh.tetra),
frequencies:r.modes.map(m=>m.f),volume:r.statistics.volume,statistics:r.statistics}));
"""
    output = subprocess.run(["node", "--input-type=module", "-e", script, json.dumps(case)],
                            cwd=ROOT, check=True, text=True, capture_output=True)
    data = json.loads(output.stdout)
    nodes = np.array(data["nodes"]).reshape(-1, 3)
    tetra = np.array(data["tetra"]).reshape(-1, 4)
    rows, cols, stiffness, mass = [], [], [], []
    volume_sum = 0.
    for ids in tetra:
        # An independently formed affine interpolation matrix, not the JS cross-product formula.
        affine = np.column_stack((np.ones(4), nodes[ids]))
        volume = abs(np.linalg.det(affine)) / 6
        gradients = np.linalg.inv(affine)[1:, :].T
        local_k = volume * gradients @ gradients.T
        local_m = volume / 20 * (np.ones((4, 4)) + np.eye(4))
        rows.extend(np.repeat(ids, 4))
        cols.extend(np.tile(ids, 4))
        stiffness.extend(local_k.ravel())
        mass.extend(local_m.ravel())
        volume_sum += volume
    n = len(nodes)
    k = coo_matrix((stiffness, (rows, cols)), shape=(n, n)).tocsr()
    m = coo_matrix((mass, (rows, cols)), shape=(n, n)).tocsr()
    eigenvalues, vectors = eigsh(k, k=15, M=m, sigma=-.04, which="LM", tol=1e-11,
                                 v0=np.linspace(.1, 1, n))
    order = np.argsort(eigenvalues)
    positive = [i for i in order if eigenvalues[i] > 1e-8][:12]
    frequencies = np.sqrt(eigenvalues[positive]) * 343 / (2 * np.pi)
    actual = np.array(data["frequencies"][:len(frequencies)])
    assert len(actual) == len(frequencies), "Browser solver returned an incomplete low-mode prefix"
    difference = max(abs(actual / frequencies - 1))
    assert difference < 2e-6, (case["id"], difference)
    assert abs(volume_sum - data["volume"]) < 1e-8
    probes = [0, n // 3, n - 1]
    records.append({**case, "settings": {"meshSize": .6, "maxModes": 24, "upper": 200},
                    "nodes": n, "elements": len(tetra), "volume": volume_sum,
                    "frequencies": frequencies.tolist(),
                    "probes": [{"node": int(node), "point": nodes[node].tolist(),
                                "magnitudes": abs(vectors[node, positive[:3]]).tolist()}
                               for node in probes]})
    print(f"{case['id']}: {n} nodes, {len(tetra)} elements; "
          f"12 modes agree within {difference * 100:.8f}%")
if args.write:
    fixture = {"method": "Independent affine-tetrahedron consistent-mass assembly + scipy eigsh/ARPACK",
               "numpy": np.__version__, "scipy": scipy.__version__, "speed": 343, "cases": records}
    (ROOT / "tests/fixtures/fem-reference.json").write_text(json.dumps(fixture, indent=2) + "\n")
