from __future__ import annotations

import uuid
from io import BytesIO
from pathlib import Path

import numpy as np
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image

APP_ROOT = Path(__file__).resolve().parent
ASSETS_DIR = APP_ROOT / "assets" / "shirts"
RESULTS_DIR = APP_ROOT / "results"

ASSETS_DIR.mkdir(parents=True, exist_ok=True)
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="T‑Shirt Try‑On MVP API")

# MVP: 開放 CORS，之後上線請收斂到你的網域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 靜態資產與結果圖
app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")
app.mount("/results", StaticFiles(directory=str(RESULTS_DIR)), name="results")


def _rgba(img: Image.Image) -> Image.Image:
    return img.convert("RGBA") if img.mode != "RGBA" else img


def load_shirt_png(shirt_id: str) -> Image.Image:
    path = ASSETS_DIR / f"{shirt_id}.png"
    if not path.exists():
        raise FileNotFoundError(f"Unknown shirt_id: {shirt_id}")
    return _rgba(Image.open(path))


def composite(photo: Image.Image, shirt: Image.Image, x: float, y: float, scale: float, rotate: float) -> Image.Image:
    """把 shirt 合成到 photo 上（MVP：仿射 + 旋轉）。
    x,y: 以照片寬高比例表示的「中心點」(0..1)
    scale: 以基準寬度(照片寬的 60%)再乘上 scale
    rotate: 角度（度）
    """
    photo = _rgba(photo)
    shirt = _rgba(shirt)

    # 基準：衣服寬度約等於照片寬的 60%
    target_w = max(20, int(photo.width * 0.60 * max(scale, 0.05)))
    ratio = target_w / max(1, shirt.width)
    target_h = max(1, int(shirt.height * ratio))
    shirt_rs = shirt.resize((target_w, target_h), Image.LANCZOS)

    if abs(rotate) > 0.01:
        shirt_rs = shirt_rs.rotate(rotate, resample=Image.BICUBIC, expand=True)

    cx = int(photo.width * x)
    cy = int(photo.height * y)
    tlx = cx - shirt_rs.width // 2
    tly = cy - shirt_rs.height // 2

    out = photo.copy()
    out.alpha_composite(shirt_rs, dest=(tlx, tly))
    return out


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/shirts")
def shirts():
    items = []
    for p in sorted(ASSETS_DIR.glob("*.png")):
        items.append({
            "id": p.stem,
            "name": p.stem.replace("_", " ").title(),
            "preview_url": f"/assets/{p.name}",
        })
    return {"shirts": items}


@app.post("/compose")
async def compose_endpoint(
    photo: UploadFile = File(...),
    shirt_id: str = Form(...),
    x: float = Form(0.5),
    y: float = Form(0.55),
    scale: float = Form(1.0),
    rotate: float = Form(0.0),
):
    raw = await photo.read()
    pil_photo = _rgba(Image.open(BytesIO(raw)))

    shirt = load_shirt_png(shirt_id)
    out = composite(pil_photo, shirt, x=x, y=y, scale=scale, rotate=rotate)

    out_id = uuid.uuid4().hex[:16]
    out_path = RESULTS_DIR / f"{out_id}.png"
    out.save(out_path, format="PNG", optimize=True)

    return {"result_url": f"/results/{out_path.name}"}
