"""Model adapters for server.py.  Each adapter is

    generate(image_path: Path, out_dir: Path, target_faces: int, progress: callable) -> Path  (a .glb file)

Select with GEN_ADAPTER=stub|triposr|sf3d|hunyuan3d|trellis.  Only 'stub' runs out of the box; the others
are thin, documented starting points - install the model's own repo/requirements first (see README.md) and
check its README for the current API, as these projects evolve.  Weights are downloaded by the model code
itself (Hugging Face) on first run.
"""
import os, struct, subprocess, sys
from pathlib import Path


def _decimate(glb: Path, target_faces: int) -> Path:
    """Optional: reduce triangle count with trimesh (pip install trimesh fast-simplification)."""
    try:
        import trimesh
        scene = trimesh.load(glb, force="scene")
        total = sum(len(g.faces) for g in scene.geometry.values())
        if total <= target_faces:
            return glb
        ratio = target_faces / total
        for name, g in list(scene.geometry.items()):
            scene.geometry[name] = g.simplify_quadric_decimation(face_count=max(100, int(len(g.faces) * ratio)))
        out = glb.with_name("model.glb")
        scene.export(out)
        return out
    except Exception as e:  # decimation is best-effort
        print("decimation skipped:", e, file=sys.stderr)
        return glb


# ---------------------------------------------------------------- stub (no GPU; for testing the pipeline)
def stub(image_path, out_dir, target_faces, progress):
    import time
    for p in (20, 50, 80):
        time.sleep(float(os.environ.get("STUB_DELAY", "0.5")))
        progress(p)
    pos = []
    for n, u, v in [((1,0,0),(0,0,-1),(0,1,0)), ((-1,0,0),(0,0,1),(0,1,0)), ((0,1,0),(1,0,0),(0,0,-1)),
                    ((0,-1,0),(1,0,0),(0,0,1)), ((0,0,1),(1,0,0),(0,1,0)), ((0,0,-1),(-1,0,0),(0,1,0))]:
        for su, sv in ((-1,-1),(1,-1),(1,1),(-1,1)):
            pos += [0.5*(n[i] + su*u[i] + sv*v[i]) + (0.5 if i == 1 else 0) for i in range(3)]
    idx = [b + o for f in range(6) for b in [f*4] for o in (0, 1, 2, 0, 2, 3)]
    binary = struct.pack(f"<{len(pos)}f", *pos) + struct.pack(f"<{len(idx)}H", *idx)
    import json
    gltf = {"asset": {"version": "2.0", "generator": "gen-server stub"}, "scene": 0, "scenes": [{"nodes": [0]}],
            "nodes": [{"mesh": 0}], "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "indices": 1, "material": 0}]}],
            "materials": [{"pbrMetallicRoughness": {"baseColorFactor": [0.95, 0.6, 0.3, 1], "metallicFactor": 0}}],
            "buffers": [{"byteLength": len(binary)}],
            "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(pos)*4, "target": 34962},
                            {"buffer": 0, "byteOffset": len(pos)*4, "byteLength": len(idx)*2, "target": 34963}],
            "accessors": [{"bufferView": 0, "componentType": 5126, "count": 24, "type": "VEC3", "min": [-.5, 0, -.5], "max": [.5, 1, .5]},
                          {"bufferView": 1, "componentType": 5123, "count": 36, "type": "SCALAR"}]}
    js = json.dumps(gltf).encode()
    js += b" " * (-len(js) % 4)
    binary += b"\0" * (-len(binary) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binary))
    glb += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(binary), 0x004E4942) + binary
    out = Path(out_dir) / "model.glb"
    out.write_bytes(glb)
    return out


# ---------------------------------------------------------------- TripoSR (VAST-AI-Research/TripoSR, ~6 GB VRAM, seconds)
def triposr(image_path, out_dir, target_faces, progress):
    repo = Path(os.environ["TRIPOSR_DIR"])  # git clone https://github.com/VAST-AI-Research/TripoSR
    progress(10)
    subprocess.run([sys.executable, "run.py", str(image_path), "--output-dir", str(out_dir),
                    "--model-save-format", "glb", "--bake-texture"], cwd=repo, check=True)
    progress(90)
    glb = next(Path(out_dir).rglob("*.glb"))
    return _decimate(glb, target_faces)


# ---------------------------------------------------------------- Stable Fast 3D (Stability-AI/stable-fast-3d, gated HF weights)
def sf3d(image_path, out_dir, target_faces, progress):
    repo = Path(os.environ["SF3D_DIR"])  # git clone https://github.com/Stability-AI/stable-fast-3d ; huggingface-cli login
    progress(10)
    subprocess.run([sys.executable, "run.py", str(image_path), "--output-dir", str(out_dir),
                    "--remesh_option", "triangle", "--target_vertex_count", str(target_faces // 2)], cwd=repo, check=True)
    progress(90)
    return next(Path(out_dir).rglob("*.glb"))


# ---------------------------------------------------------------- Hunyuan3D-2 (Tencent/Hunyuan3D-2, shape + optional paint)
_hy = {}
def hunyuan3d(image_path, out_dir, target_faces, progress):
    # pip install -r requirements.txt && pip install -e .  inside a clone of https://github.com/Tencent/Hunyuan3D-2
    from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline, FaceReducer
    from hy3dgen.rembg import BackgroundRemover
    from PIL import Image
    if "shape" not in _hy:  # load once, keep on GPU
        _hy["shape"] = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained("tencent/Hunyuan3D-2")
        _hy["rembg"] = BackgroundRemover()
        if os.environ.get("HY_TEXTURE", "1") == "1":
            from hy3dgen.texgen import Hunyuan3DPaintPipeline
            _hy["paint"] = Hunyuan3DPaintPipeline.from_pretrained("tencent/Hunyuan3D-2")
    img = _hy["rembg"](Image.open(image_path).convert("RGB"))
    progress(15)
    mesh = _hy["shape"](image=img)[0]
    mesh = FaceReducer()(mesh, max_facenum=target_faces)
    progress(60)
    if "paint" in _hy:
        mesh = _hy["paint"](mesh, image=img)
    out = Path(out_dir) / "model.glb"
    mesh.export(out)
    return out


# ---------------------------------------------------------------- TRELLIS (microsoft/TRELLIS, image-large, >= 16 GB VRAM)
_tr = {}
def trellis(image_path, out_dir, target_faces, progress):
    # Follow the TRELLIS setup.sh in a clone of https://github.com/microsoft/TRELLIS and run from there.
    os.environ.setdefault("SPCONV_ALGO", "native")
    from trellis.pipelines import TrellisImageTo3DPipeline
    from trellis.utils import postprocessing_utils
    from PIL import Image
    if "p" not in _tr:
        _tr["p"] = TrellisImageTo3DPipeline.from_pretrained("microsoft/TRELLIS-image-large")
        _tr["p"].cuda()
    progress(10)
    outputs = _tr["p"].run(Image.open(image_path), seed=1)
    progress(70)
    # simplify is a fraction of faces to REMOVE; texture baked to a 1024 px atlas
    glb = postprocessing_utils.to_glb(outputs["gaussian"][0], outputs["mesh"][0], simplify=0.95, texture_size=1024)
    out = Path(out_dir) / "model.glb"
    glb.export(out)
    return _decimate(out, target_faces)


ADAPTERS = {"stub": stub, "triposr": triposr, "sf3d": sf3d, "hunyuan3d": hunyuan3d, "trellis": trellis}


def get(name):
    if name not in ADAPTERS:
        raise SystemExit(f"Unknown GEN_ADAPTER {name!r}; choose one of {', '.join(ADAPTERS)}")
    return ADAPTERS[name]
