"""Render 3 real frames per orientation for all styles, build or check a contact sheet."""

import argparse, io, json, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("project", type=Path, help="Initialized project")
parser.add_argument("--write", action="store_true", help="Write docs previews")
parser.add_argument("--jobs", type=int, default=3)
parser.add_argument("--only", nargs="+")
args = parser.parse_args()
project = args.project.resolve()
catalog = json.loads((project / "styles/catalog.json").read_text("utf8"))
names = args.only or list(catalog)
assert not (args.only and args.write)
assert len(catalog) == 64 and len({v["family"] for v in catalog.values()}) == 16
assert len({(v["family"], v["variant"]) for v in catalog.values()}) == 64
base = json.loads((project / "config.json").read_text("utf8"))
out = Path(__file__).resolve().parents[1] / "docs"


def render(job):
    key, w, h = job
    cfg = dict(
        base,
        style=key,
        preset=catalog[key],
        scene="styles/index.js",
        width=w,
        height=h,
        scale=1,
        samples=1,
        speed=1,
        frames=3,
        fps=1,
        seconds=3,
        quality="final",
    )
    with tempfile.TemporaryDirectory() as folder:
        spec = Path(folder) / "spec.json"
        spec.write_text(json.dumps(cfg), "utf8")
        result = subprocess.run(
            ["node", "capture.mjs", spec], cwd=project, capture_output=True, timeout=60
        )
    if result.returncode:
        raise RuntimeError(f"{key} {result.stderr.decode('utf8', 'replace')}")
    signature = b"\x89PNG\r\n\x1a\n"
    images = [
        Image.open(io.BytesIO(signature + part)).convert("RGB")
        for part in result.stdout.split(signature)[1:]
    ]
    assert len(images) == 3 and all(im.size == (w, h) for im in images), key
    assert all(im.convert("L").getextrema()[1] > 22 for im in images), key
    assert any(ImageChops.difference(im, images[0]).getbbox() for im in images[1:]), (
        key + " static"
    )
    return key, images[1]


def sheet(cards, number, w, h, cols):
    font = ImageFont.load_default(size=23)
    image = Image.new(
        "RGB",
        ((w + 16) * cols + 16, (h + 60) * ((len(cards) + cols - 1) // cols) + 16),
        "#101116",
    )
    draw = ImageDraw.Draw(image)
    for k, (key, card) in enumerate(cards):
        x = 16 + (w + 16) * (k % cols)
        y = 16 + (h + 60) * (k // cols)
        image.paste(card, (x, y))
        draw.text((x + 3, y + h + 10), key, font=font, fill="#e0e1ef")
    image.save(out / f"styles-{number}.jpg", quality=91, subsampling=0)


with ThreadPoolExecutor(args.jobs) as pool:
    for w, h in ((448, 252), (225, 400)):
        cards = []
        for name, frame in pool.map(render, [(key, w, h) for key in names]):
            cards.append((name, frame))
            print(w, name, flush=True)
        if args.write and w > h:
            for i in range(4):
                sheet(cards[i * 16 : i * 16 + 16], i + 1, w, h, 4)
        if args.write and w < h:
            sheet(
                [
                    cards[i]
                    for i in (
                        0,
                        4,
                        8,
                        14,
                        18,
                        20,
                        26,
                        30,
                        33,
                        37,
                        42,
                        46,
                        49,
                        52,
                        56,
                        63,
                    )
                ],
                "vertical",
                w,
                h,
                8,
            )
print("OK", len(names), "styles, 2 aspects, 3 samples each")
