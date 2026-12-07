"""Postcard Planet - reference image-to-3D wrapper server (FastAPI).

Implements the "custom generator" contract used by /api/pp/admin/review + /api/pp/admin/poll:
  POST /generate        {"id", "image": "<data URL>", "name", "target_faces"} -> {"job": "<id>"}
  GET  /status/{job}    -> {"status": "queued|running|done|failed", "progress": 0-100, "glb_url", "error"}
  GET  /files/{job}.glb -> model/gltf-binary
  GET  /health          -> {"ok": true, "adapter", "queue"}   (no auth)
All routes except /health need "Authorization: Bearer $GEN_TOKEN".
One GPU job runs at a time (single worker thread); others wait in a FIFO queue.

Run:  GEN_TOKEN=change-me GEN_ADAPTER=stub uvicorn server:app --host 127.0.0.1 --port 8000
Expose: cloudflared tunnel --url http://localhost:8000
"""
import asyncio, base64, binascii, concurrent.futures, contextlib, hmac, os, re, secrets, time, traceback
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse

import adapters

TOKEN = os.environ.get("GEN_TOKEN", "")
ADAPTER = os.environ.get("GEN_ADAPTER", "stub")
WORK = Path(os.environ.get("GEN_WORK_DIR", "./work")).resolve()
PUBLIC_URL = os.environ.get("GEN_PUBLIC_URL", "").rstrip("/")  # optional, e.g. https://xyz.trycloudflare.com
MAX_IMAGE = int(os.environ.get("GEN_MAX_IMAGE_BYTES", str(10 * 1024 * 1024)))
MAX_QUEUE = int(os.environ.get("GEN_MAX_QUEUE", "20"))
KEEP_SECONDS = 3 * 86400
if len(TOKEN) < 8:
    raise SystemExit("Set GEN_TOKEN (>= 8 chars) - the same value goes into CUSTOM_GEN_TOKEN on Cloudflare.")
generate = adapters.get(ADAPTER)  # generate(image_path: Path, out_dir: Path, target_faces: int, progress) -> Path (.glb)

WORK.mkdir(parents=True, exist_ok=True)


@contextlib.asynccontextmanager
async def lifespan(_app):
    tasks = [asyncio.create_task(worker()), asyncio.create_task(janitor())]
    yield
    for t in tasks:
        t.cancel()


app = FastAPI(title="postcard-planet-gen", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
jobs: dict[str, dict] = {}
queue: "asyncio.Queue[str]" = asyncio.Queue()
gpu = concurrent.futures.ThreadPoolExecutor(max_workers=1)  # one job at a time
DATA_URL = re.compile(r"^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=\s]+)$")


def auth(request: Request):
    h = request.headers.get("authorization", "")
    given = h[7:].strip() if h.lower().startswith("bearer ") else ""
    if not hmac.compare_digest(given.encode(), TOKEN.encode()):
        raise HTTPException(401, "unauthorized")


def base_url(request: Request) -> str:
    if PUBLIC_URL:
        return PUBLIC_URL
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    host = request.headers.get("x-forwarded-host", request.headers.get("host", "localhost"))
    return f"{proto}://{host}"


async def worker():
    loop = asyncio.get_running_loop()
    while True:
        job_id = await queue.get()
        job = jobs.get(job_id)
        if not job:
            continue
        job.update(status="running", progress=5, started=time.time())

        def progress(p):  # adapters may call this from the worker thread
            job["progress"] = max(job["progress"], min(99, int(p)))

        try:
            out = await loop.run_in_executor(gpu, generate, job["image"], job["dir"], job["target_faces"], progress)
            out = Path(out)
            data = out.read_bytes()
            if data[:4] != b"glTF":
                raise RuntimeError("adapter did not produce a binary glTF (.glb)")
            if out.resolve() != (job["dir"] / "model.glb").resolve():
                (job["dir"] / "model.glb").write_bytes(data)
            job.update(status="done", progress=100, finished=time.time())
        except Exception as e:  # keep the server alive whatever the model does
            traceback.print_exc()
            job.update(status="failed", error=str(e)[:200], finished=time.time())
        finally:
            queue.task_done()


async def janitor():
    while True:
        await asyncio.sleep(3600)
        cut = time.time() - KEEP_SECONDS
        for jid, j in list(jobs.items()):
            if j.get("finished") and j["finished"] < cut:
                for f in j["dir"].glob("*"):
                    f.unlink(missing_ok=True)
                j["dir"].rmdir()
                jobs.pop(jid, None)


@app.get("/health")
async def health():
    return {"ok": True, "adapter": ADAPTER, "queue": queue.qsize()}


@app.post("/generate")
async def create(request: Request):
    auth(request)
    if int(request.headers.get("content-length") or 0) > MAX_IMAGE * 4 // 3 + 4096:
        raise HTTPException(413, "too large")
    body = await request.json()
    m = DATA_URL.match(str(body.get("image", "")))
    if not m:
        raise HTTPException(400, "image must be a data URL (jpeg/png/webp)")
    try:
        raw = base64.b64decode(m.group(2), validate=False)
    except binascii.Error:
        raise HTTPException(400, "bad base64")
    if len(raw) > MAX_IMAGE:
        raise HTTPException(413, "image too large")
    if queue.qsize() >= MAX_QUEUE:
        raise HTTPException(503, "queue full")
    job_id = secrets.token_hex(8)
    d = WORK / job_id
    d.mkdir()
    img = d / f"input.{'jpg' if m.group(1) == 'jpeg' else m.group(1)}"
    img.write_bytes(raw)
    faces = int(body.get("target_faces") or 20000)
    jobs[job_id] = {"status": "queued", "progress": 0, "dir": d, "image": img, "error": None,
                    "target_faces": max(500, min(faces, 200000)), "ref": str(body.get("id", ""))[:40], "created": time.time()}
    await queue.put(job_id)
    return {"job": job_id}


@app.get("/status/{job_id}")
async def status(job_id: str, request: Request):
    auth(request)
    j = jobs.get(job_id)
    if not j:
        raise HTTPException(404, "unknown job")
    out = {"status": j["status"], "progress": j["progress"]}
    if j["status"] == "done":
        out["glb_url"] = f"{base_url(request)}/files/{job_id}.glb"
    if j["error"]:
        out["error"] = j["error"]
    return out


@app.get("/files/{job_id}.glb")
async def file(job_id: str, request: Request):
    auth(request)
    j = jobs.get(job_id)
    if not j or j["status"] != "done":
        raise HTTPException(404, "not ready")
    return FileResponse(j["dir"] / "model.glb", media_type="model/gltf-binary")
