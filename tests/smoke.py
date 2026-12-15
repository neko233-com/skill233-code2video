"""Exercise the public CLI against a clean initialized project. No network calls."""

import json, sys, tempfile, subprocess
from pathlib import Path
from PIL import Image

project = Path(sys.argv[1]).resolve()


def cli(*args, fail=False):
    result = subprocess.run(
        [sys.executable, "render.py", *map(str, args)],
        cwd=project,
        capture_output=True,
        encoding="utf8",
        errors="replace",
        timeout=180,
    )
    if bool(result.returncode) != fail:
        raise AssertionError((args, result.stdout, result.stderr))
    return result.stdout


with tempfile.TemporaryDirectory() as folder:
    path = Path(folder)
    assert len(cli("styles").splitlines()) == 64
    for idx, (style, music) in enumerate(
        zip(
            [
                "mist-peaks",
                "chrome",
                "brutal",
                "prism",
                "silk-flow",
                "arcade-run",
                "rain-city",
            ],
            ["ambient", "drift", "pulse", "tide", "pluck", "arcade", "breakbeat"],
            strict=True,
        )
    ):
        dst = path / (style + ".mp4")
        extra = (
            [
                "--palette",
                "12132b,125051,88ffaa,f9efa8,fefefe",
                "--speed",
                "1.25",
                "--title",
                "跃迁",
                "--subtitle",
                "IN MOTION",
            ]
            if not idx
            else []
        )
        cli(
            dst,
            "--style",
            style,
            "--music",
            music,
            "--frames",
            24,
            "--fps",
            "24000/1001",
            "--size",
            "180x320",
            *extra,
        )
        info = json.loads(dst.with_suffix(".qc.json").read_text("utf8"))["result"]
        assert (
            info["frames"] == 24
            and info["fps"] == "24000/1001"
            and info["size"] == [180, 320]
        )
        assert info["audio"]["channels"] == 2 and float(info["audio"]["LUFS"]) > -60
        assert info["nearBlackFrames"] == 0 and info["identicalThumbnailPairs"] < 23
        print(style, music, info["audio"]["LUFS"], flush=True)
    cli("verify", dst)
    cli(dst, "--style", "chrome", fail=True)
    still = path / "koi.png"
    cli(still, "--alpha", "--mode", "3d", "--size", "360x360", "--frame", 8)
    assert Image.open(still).getchannel("A").getextrema() == (0, 255)
    layer = path / "parallax.png"
    cli(layer, "--mode", "2.5d", "--size", "320x180", "--frame", 12)
    image = Image.open(layer).convert("RGB")
    assert image.size == (320, 180) and len(image.getcolors(320 * 180) or []) > 40
    cli(
        path / "mix.mp4",
        "--sequence",
        "reel.json",
        "--duration",
        15,
        "--size",
        "320x180",
        "--fps",
        3,
        "--silent",
        "--samples",
        2,
    )
    cli(path / "bad.mp4", "--style", "unknown", fail=True)
    cli(path / "bad.mp4", "--style", "radar", "--palette", "fff", fail=True)
    cli(path / "bad.mp4", "--sequence", "reel.json", "--duration", 6, fail=True)
    print(
        "OK: 7 scores, rational fps, verification, overwrite guard, alpha, 2.5d parallax, sequence, invalid inputs"
    )
