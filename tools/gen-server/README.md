# Postcard Planet image-to-3D server (reference wrapper)

This is a small FastAPI server. It wraps an open image-to-3D model on your own GPU and gives it the "custom generator" contract that the site's admin endpoints call (`/api/pp/admin/review` → `generate3d`, then `/api/pp/admin/poll`). The full contract is in `functions/api/pp/README.md`.

| Route | Auth | Answer |
|---|---|---|
| `POST /generate` `{id, image: data URL, name, target_faces}` | Bearer | `{"job": "<id>"}` (jobs are queued) |
| `GET /status/{job}` | Bearer | `{"status": "queued|running|done|failed", "progress", "glb_url", "error"}` |
| `GET /files/{job}.glb` | Bearer | `model/gltf-binary` |
| `GET /health` | none | `{"ok", "adapter", "queue"}` |

How it runs:
- Jobs run one at a time on a single worker thread, so the GPU never holds two models' activations at once. Up to `GEN_MAX_QUEUE` (20) jobs wait in FIFO order.
- Finished jobs are deleted after 3 days, and the site copies each GLB into its own KV long before then.
- The job list is kept in memory, so a restart forgets queued jobs. The site's poll then reports `task-not-found`, and you click **Generate 3D** again.

## Quick start (stub adapter, no GPU)

```bash
cd tools/gen-server
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
GEN_TOKEN=$(openssl rand -hex 24) GEN_ADAPTER=stub uvicorn server:app --host 127.0.0.1 --port 8000
```

The stub returns an orange cube after about 1.5 s. Use it to test the whole pipeline before you install a real model.

### Environment

| Var | Default | Meaning |
|---|---|---|
| `GEN_TOKEN` | (required, at least 8 chars) | Shared secret. Use the same value for `CUSTOM_GEN_TOKEN` on Cloudflare. |
| `GEN_ADAPTER` | `stub` | One of `stub`, `triposr`, `sf3d`, `hunyuan3d` or `trellis` (see `adapters.py`). |
| `GEN_WORK_DIR` | `./work` | Where input images and output GLBs are kept. |
| `GEN_PUBLIC_URL` | (auto) | Public base URL for `glb_url`. If unset, it comes from the `Host` and `X-Forwarded-*` headers, which works through cloudflared. |
| `GEN_MAX_IMAGE_BYTES` | 10 MB | Size limit for input images. |
| `GEN_MAX_QUEUE` | 20 | Queue length. Beyond it, `/generate` answers 503. |

## Expose it to Cloudflare (free quick tunnel)

```bash
cloudflared tunnel --url http://localhost:8000
# → prints https://<random-words>.trycloudflare.com
```

In the Cloudflare Pages project, set `CUSTOM_GEN_URL=https://<random-words>.trycloudflare.com` and the secret `CUSTOM_GEN_TOKEN=<GEN_TOKEN>`. You can also set `GEN_PROVIDER=custom`. Then redeploy.

A quick-tunnel URL changes every time cloudflared restarts. For a stable URL, create a named tunnel (`cloudflared tunnel login && cloudflared tunnel create pp-gen && cloudflared tunnel route dns pp-gen gen.example.com`) and run it with `cloudflared tunnel run --url http://localhost:8000 pp-gen`.

Keep uvicorn bound to `127.0.0.1`. The tunnel is then the only way in, and every route except `/health` needs the token.

## Adapters

Each adapter is a function `generate(image_path, out_dir, target_faces, progress) -> Path to .glb`. Install the model's own repository and requirements first. Weights download from Hugging Face on first run; nothing here downloads them for you. The code in `adapters.py` is a starting point. These projects change their APIs, so check each repository's README if a call fails. To add your own model, write one function and register it in `ADAPTERS`.

| Adapter | Repo | VRAM (approx.) | Speed | Notes |
|---|---|---|---|---|
| `triposr` | github.com/VAST-AI-Research/TripoSR (MIT) | ~6 GB | ~1–10 s | Runs `python run.py <img> --output-dir <dir> --model-save-format glb --bake-texture` in `$TRIPOSR_DIR`. Good default for low-end GPUs. Lower geometry quality. |
| `sf3d` | github.com/Stability-AI/stable-fast-3d (Stability community licence; gated weights, run `huggingface-cli login`) | ~6–8 GB | ~1–5 s | Runs `python run.py <img> --output-dir <dir> --remesh_option triangle --target_vertex_count N` in `$SF3D_DIR`. UV-unwrapped textured GLB. |
| `hunyuan3d` | github.com/Tencent/Hunyuan3D-2 (Tencent Hunyuan community licence, which has territory limits, so read it) | ~6 GB shape only, ~16 GB with texture | ~30 s–2 min | Python API: `Hunyuan3DDiTFlowMatchingPipeline.from_pretrained('tencent/Hunyuan3D-2')`, then `BackgroundRemover`, `FaceReducer(max_facenum=target_faces)`, and optionally `Hunyuan3DPaintPipeline` for the texture (`HY_TEXTURE=0` skips it). Best quality-to-cost ratio for "souvenir" models. |
| `trellis` | github.com/microsoft/TRELLIS (MIT; `microsoft/TRELLIS-image-large`) | ≥ 16 GB | ~20–60 s | Python API: `TrellisImageTo3DPipeline.from_pretrained(...).cuda().run(img, seed=1)`, then `postprocessing_utils.to_glb(gaussian, mesh, simplify=0.95, texture_size=1024)`. Run uvicorn from inside the TRELLIS checkout so `trellis` can be imported. |

For `triposr` and `trellis`, `_decimate()` reduces the mesh to `target_faces` (about 20k) when `trimesh` and `fast-simplification` are installed. The site accepts GLBs up to 20 MB, and models of about 20k triangles with a 1024 px texture usually come in around 1–3 MB.

Photo tips for good results: one clear subject, a plain background, and little occlusion. Landscape photos of whole streets give poor models, and the postcard billboard still shows them nicely.

## Test

```bash
TOKEN=...; IMG=$(python3 -c "import base64;print('data:image/jpeg;base64,'+base64.b64encode(open('photo.jpg','rb').read()).decode())")
curl -s -X POST localhost:8000/generate -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
     -d "{\"id\":\"t1\",\"image\":\"$IMG\",\"name\":\"test\",\"target_faces\":20000}"
curl -s localhost:8000/status/<job> -H "authorization: Bearer $TOKEN"
```

This server was tested end to end with the `stub` adapter against `wrangler pages dev`: generate3d → poll (running 20%) → poll (done) → GLB stored in KV and served at `/api/pp/model/<cid>`. The GPU adapters have not been run here.
