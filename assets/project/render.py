"""Render authored JavaScript frames locally. All relative paths are project-relative."""

from pathlib import Path
from fractions import Fraction
import argparse, json, os, subprocess as sp, tempfile, shutil, re

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)


def run(cmd, **kw):
    return sp.run([str(s) for s in cmd], check=True, **kw)


def read(cmd):
    return run(cmd, stdout=sp.PIPE).stdout.decode("utf-8", "replace").strip()


def ffmpeg():
    if os.getenv("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        from imageio_ffmpeg import get_ffmpeg_exe

        return get_ffmpeg_exe()
    except ImportError:
        if shutil.which("ffmpeg"):
            return "ffmpeg"
        raise SystemExit("Install imageio-ffmpeg or put ffmpeg on PATH.")


def probe():
    return (
        os.getenv("FFPROBE")
        or shutil.which("ffprobe")
        or read(["node", "-p", "require('@ffprobe-installer/ffprobe').path"])
    )


def setup():
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise SystemExit("Node and npm required")
    run([npm, "ci", "--ignore-scripts", "--no-audit", "--no-fund"])
    if not os.getenv("C2V_BROWSER"):
        run(
            [
                "node",
                "node_modules/playwright-core/cli.js",
                "install",
                "--only-shell",
                "--no-remove",
                "chromium",
            ]
        )
    for exe in [ffmpeg(), probe()]:
        print(read([exe, "-version"]).splitlines()[0])


def number(x, lo=0, hi=1e10):
    v = float(x)
    if not lo <= v <= hi:
        raise ValueError(f"{v} outside [{lo}, {hi}]")
    return v


MUSIC = ("tide", "ambient", "pulse", "drift", "pluck", "arcade", "breakbeat")


def catalog():
    return json.loads(Path("styles/catalog.json").read_text(encoding="utf-8"))


def resolve_style(opts, presets):
    style = opts.get("style")
    if style not in presets:
        raise ValueError(f"Unknown style {style}. Run python render.py styles")
    preset = dict(presets[style])
    if opts.get("palette") is not None:
        colors = opts["palette"]
        if isinstance(colors, str):
            colors = colors.split(",")
        if (
            not isinstance(colors, list)
            or len(colors) != 5
            or not all(
                isinstance(x, str) and re.fullmatch("#?[0-9a-fA-F]{6}", x.strip())
                for x in colors
            )
        ):
            raise ValueError("Expected five comma-separated RGB hex colors")
        preset["palette"] = ["#" + x.strip().lstrip("#") for x in colors]
    opts.update(preset=preset, speed=number(opts.get("speed", 1), 0.001, 100))


def spec(a):
    cfg = json.loads(Path(a.config).read_text(encoding="utf-8-sig"))
    for k in [
        "size",
        "fps",
        "duration",
        "quality",
        "mode",
        "scale",
        "samples",
        "seed",
        "shutter",
        "scene",
        "sequence",
        "style",
        "title",
        "subtitle",
        "palette",
        "speed",
        "music",
    ]:
        if getattr(a, k, None) != None:
            cfg[k] = getattr(a, k)
    w, h = map(int, str(cfg["size"]).lower().replace("×", "x").split("x"))
    fps = Fraction(str(cfg["fps"]))
    if min(w, h) < 1 or fps <= 0 or max(fps.numerator, fps.denominator) > 2147483647:
        raise ValueError("Invalid size or fps")
    if a.frames is not None and a.duration is not None:
        raise ValueError("Choose frames or duration")
    n = (
        a.frames
        if a.frames != None
        else int(Fraction(str(cfg["duration"])) * fps + Fraction(1, 2))
    )
    if n < 1:
        raise ValueError("Duration must reach one frame")
    if cfg["mode"] not in ("2d", "2.5d", "3d", "hybrid"):
        raise ValueError("mode must be 2d, 2.5d, 3d or hybrid")
    if cfg["quality"] not in ("draft", "final", "master"):
        raise ValueError("Unknown quality")
    samples = int(cfg["samples"])
    if samples < 1 or samples != cfg["samples"]:
        raise ValueError("samples must be a positive integer")
    cfg.update(
        width=w,
        height=h,
        rate=str(fps),
        fps=float(fps),
        frames=n,
        seconds=float(n / fps),
        scale=number(cfg["scale"], 0.01, 16),
        shutter=number(cfg["shutter"], 0, 1),
        alpha=a.alpha,
        still=a.frame,
        seed=int(cfg["seed"]),
    )
    style = cfg.get("style")
    sequence = cfg.get("sequence")
    if style or sequence:
        if a.scene or a.alpha or (style and sequence):
            raise ValueError(
                "Choose one opaque --style or --sequence without --scene or --alpha"
            )
        presets = catalog()
        if style:
            resolve_style(cfg, presets)
            cfg.update(scene="styles/index.js")
            cfg.setdefault("music", cfg["preset"]["music"])
        else:
            if any(
                getattr(a, k) is not None
                for k in ("palette", "title", "subtitle", "speed")
            ):
                raise ValueError(
                    "Set palette, title, subtitle and speed inside individual shots"
                )
            shots = json.loads(Path(sequence).read_text(encoding="utf-8-sig"))
            if not isinstance(shots, list) or not shots:
                raise ValueError("Sequence must be a nonempty JSON array")
            last = -1
            for i, shot in enumerate(shots):
                if not isinstance(shot, dict) or set(shot) - {
                    "style",
                    "title",
                    "subtitle",
                    "speed",
                    "palette",
                    "at",
                    "transition",
                    "blend",
                }:
                    raise ValueError(f"Invalid keys for shot {i}")
                resolve_style(shot, presets)
                at = number(shot["at"])
                if (not i and at != 0) or at <= last or at >= cfg["seconds"]:
                    raise ValueError(
                        "Start at zero, then use increasing times within the film"
                    )
                last = shot["at"] = at
                transition = shot.setdefault("transition", "cut")
                if transition not in ("cut", "fade", "wipe", "iris") or (
                    i == 0 and transition != "cut"
                ):
                    raise ValueError(
                        "Start with cut. Available transitions: cut, fade, wipe, iris"
                    )
                shot["blend"] = (
                    number(shot.get("blend", 0.35), 0.0001)
                    if transition != "cut"
                    else 0
                )
            for i, shot in enumerate(shots):
                end = shots[i + 1]["at"] if i + 1 < len(shots) else cfg["seconds"]
                if shot["at"] + shot["blend"] > end + 1e-9:
                    raise ValueError(f"Transition exceeds shot {i}")
            cfg.update(scene="styles/sequence.js", shots=shots)
            cfg.setdefault("music", shots[0]["preset"]["music"])
    elif any(
        getattr(a, k) is not None for k in ("palette", "title", "subtitle", "speed")
    ):
        raise ValueError("Title, subtitle, palette and speed require --style")
    cfg.setdefault("music", "tide")
    if cfg["music"] not in MUSIC:
        raise ValueError("Unknown music preset")
    return cfg


def audio(c, tmp):
    opts = c.get("audio", {})
    items = list(opts.get("tracks", []))
    if opts.get("synth", False):
        run(["node", "score.mjs", tmp / "spec.json", tmp / "score.wav"])
        items.insert(
            0, dict(file=tmp / "score.wav", gain=opts.get("gain", 1), role="music")
        )
    if not items:
        raise ValueError(
            "No audio configured. Supply tracks, enable synth or use --silent."
        )
    cmd = [ffmpeg(), "-v", "error", "-y"]
    for item in items:
        cmd += ["-i", str(item["file"])]
    filters = []
    groups = {"voice": [], "music": [], "sfx": []}
    for i, item in enumerate(items):
        role = item.get("role", "sfx")
        if role not in groups:
            raise ValueError("Bad track role")
        length = number(item.get("duration", c["seconds"]), 0.00001)
        delay = round(48000 * number(item.get("at", 0)))
        if delay >= round(48000 * c["seconds"]):
            raise ValueError("Audio starts after last frame")
        start = number(item.get("trim", 0))
        gain = number(item.get("gain", 1))
        chain = f"[{i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=start={start}:duration={length},asetpts=PTS-STARTPTS,volume={gain}"
        for fade, key in [("in", "fadeIn"), ("out", "fadeOut")]:
            d = number(item.get(key, 0))
            if d:
                chain += f",afade=t={fade}:st={0 if fade == 'in' else max(0, length - d)}:d={d}"
        filters.append(
            chain
            + f",adelay={delay}S:all=1,apad,atrim=end_sample={round(c['seconds'] * 48000)}[a{i}]"
        )
        groups[role].append(f"[a{i}]")
    parts = []
    for role, inputs in groups.items():
        if inputs:
            filters.append(
                "".join(inputs) + f"amix=inputs={len(inputs)}:normalize=0[{role}]"
            )
            parts.append("[" + role + "]")
    if groups["music"] and groups["voice"] and opts.get("duck", True):
        filters += [
            "[voice]asplit=2[vo][key]",
            "[music][key]sidechaincompress=threshold=0.04:ratio=6:attack=8:release=220[under]",
        ]
        parts = ["[vo]", "[under]"] + (["[sfx]"] if groups["sfx"] else [])
    filters.append(
        "".join(parts)
        + f"amix=inputs={len(parts)}:normalize=0,alimiter=limit=0.86:level=0:latency=1[out]"
    )
    run(
        cmd
        + [
            "-filter_complex",
            ";".join(filters),
            "-map",
            "[out]",
            "-ar",
            "48000",
            "-c:a",
            "pcm_s24le",
            tmp / "mix.wav",
        ]
    )


def check(path, expect=None, sound=True, sheet=None):
    meta = json.loads(
        read(
            [
                probe(),
                "-v",
                "error",
                "-show_streams",
                "-show_format",
                "-of",
                "json",
                path,
            ]
        )
    )
    v = next(x for x in meta["streams"] if x["codec_type"] == "video")
    a = next((x for x in meta["streams"] if x["codec_type"] == "audio"), None)
    rate = Fraction(v["avg_frame_rate"])
    info = {
        "codec": v["codec_name"],
        "pixelFormat": v["pix_fmt"],
        "size": [v["width"], v["height"]],
        "fps": str(rate),
        "seconds": float(v["duration"]),
        "audio": None,
    }
    if expect:
        if info["size"] != [expect["width"], expect["height"]] or rate != Fraction(
            expect["rate"]
        ):
            raise ValueError(f"Unexpected format {info}")
        if bool(a) != sound:
            raise ValueError("Unexpected audio stream layout")
    if a:
        info["audio"] = {
            k: a.get(k) for k in ("codec_name", "sample_rate", "channels", "duration")
        }
        if abs(float(a["duration"]) - info["seconds"]) > max(0.025, 1 / float(rate)):
            raise ValueError("A/V duration mismatch")
        r = run(
            [
                ffmpeg(),
                "-hide_banner",
                "-xerror",
                "-nostats",
                "-i",
                path,
                "-vn",
                "-af",
                "ebur128=peak=true:framelog=verbose",
                "-f",
                "null",
                "-",
            ],
            stderr=sp.PIPE,
        )
        values = re.findall(
            r"(?:I:|Peak:)\s+([-\d.]+|-inf)",
            r.stderr.decode(errors="replace").split("Summary:")[-1],
        )
        info["audio"].update(zip(("LUFS", "truePeakDB"), values))
    cmd = [
        ffmpeg(),
        "-nostdin",
        "-v",
        "error",
        "-xerror",
        "-i",
        str(path),
        "-an",
        "-vf",
        "scale=64:36:flags=area",
        "-fps_mode",
        "passthrough",
        "-pix_fmt",
        "gray",
        "-f",
        "rawvideo",
        "-",
    ]
    n = flat = dark = 0
    prev = None
    with sp.Popen(cmd, stdout=sp.PIPE) as p:
        while True:
            frame = p.stdout.read(64 * 36)
            if not frame:
                break
            if len(frame) != 64 * 36:
                raise ValueError("Truncated frame")
            n += 1
            flat += int(prev == frame)
            dark += int(max(frame) < 10)
            prev = frame
        if p.wait():
            raise ValueError("Decode failed")
    info.update(frames=n, nearBlackFrames=dark, identicalThumbnailPairs=flat)
    if expect and n != expect["frames"]:
        raise ValueError(f"Frame count mismatch {n}")
    if sheet:
        samples = sorted({round(j * (n - 1) / 7) for j in range(8)})
        vf = (
            "select="
            + ("+".join("eq(n\\,%d)" % j for j in samples))
            + ",scale=288:248:force_original_aspect_ratio=decrease,pad=288:248:(ow-iw)/2:(oh-ih)/2:color=0x101018,tile=4x2:nb_frames="
            + str(len(samples))
        )
        run(
            [
                ffmpeg(),
                "-v",
                "error",
                "-y",
                "-i",
                path,
                "-an",
                "-vf",
                vf,
                "-frames:v",
                "1",
                "-q:v",
                "2",
                sheet,
            ]
        )
    print(json.dumps(info, ensure_ascii=False, indent=2))
    return info


def render(a):
    c = spec(a)
    dst = Path(a.output).resolve()
    still = a.frame is not None
    if dst.suffix.lower() != (".png" if still else ".mp4"):
        raise ValueError("Use .png with --frame, .mp4 for video")
    if still and not 0 <= a.frame < c["frames"]:
        raise ValueError("Frame out of range")
    if a.alpha and not still:
        raise ValueError("Alpha is for PNG stills")
    dst.parent.mkdir(parents=True, exist_ok=True)
    doc = dst.with_suffix(".qc.json")
    sheet = dst.with_suffix(".sheet.jpg")
    for f in [dst] if still else [dst, doc, sheet]:
        if f.exists() and not a.replace:
            raise FileExistsError(f"{f} exists, use another name or --replace")
    print(
        f"{c['size']} @ {c['rate']}, {c['frames']} frames, {c['seconds']:.6f}s",
        flush=True,
    )
    with tempfile.TemporaryDirectory(prefix=".c2v-", dir=dst.parent) as d:
        tmp = Path(d)
        specfile = tmp / "spec.json"
        specfile.write_text(json.dumps(c), encoding="utf-8")
        js = ["node", "capture.mjs", str(specfile)]
        if still:
            run(js + [tmp / "still.png"])
            os.replace(tmp / "still.png", dst)
            return
        if not a.silent:
            audio(c, tmp)
        pix = "yuv420p" if c["width"] % 2 == 0 and c["height"] % 2 == 0 else "yuv444p"
        if pix != "yuv420p":
            print("Odd size preserved via H.264 4:4:4. Check target decoder support.")
        crf, preset = {
            "draft": (21, "veryfast"),
            "final": (16, "fast"),
            "master": (12, "medium"),
        }[c["quality"]]
        cmd = [
            ffmpeg(),
            "-v",
            "error",
            "-y",
            "-f",
            "image2pipe",
            "-framerate",
            c["rate"],
            "-c:v",
            "png" if c["quality"] != "draft" else "mjpeg",
            "-i",
            "pipe:0",
        ]
        if not a.silent:
            cmd += [
                "-i",
                str(tmp / "mix.wav"),
                "-c:a",
                "aac",
                "-b:a",
                "256k",
                "-ar",
                "48000",
            ]
        cmd += [
            "-vf",
            "scale=out_color_matrix=bt709:out_range=tv,setsar=1",
            "-pix_fmt",
            pix,
            "-colorspace",
            "bt709",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-c:v",
            "libx264",
            "-crf",
            str(crf),
            "-preset",
            preset,
            "-movflags",
            "+faststart",
            str(tmp / "film.mp4"),
        ]
        with sp.Popen(js, stdout=sp.PIPE) as frames:
            try:
                run(cmd, stdin=frames.stdout)
            finally:
                frames.stdout.close()
            if frames.wait():
                raise ValueError("Browser rendering failed")
        result = check(tmp / "film.mp4", c, not a.silent, tmp / "sheet.jpg")
        (tmp / "report.json").write_text(
            json.dumps({"result": result, "config": c}, indent=2, ensure_ascii=False),
            encoding="utf8",
        )
        for name, to in [("sheet.jpg", sheet), ("report.json", doc), ("film.mp4", dst)]:
            os.replace(tmp / name, to)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "output",
        help="setup | styles | path to .mp4 | path to .png with --frame | verify",
    )
    p.add_argument("input", nargs="?", help="video for verify")
    for k in ["size", "fps", "duration", "scene"]:
        p.add_argument("--" + k)
    for k in ["frames", "frame", "samples", "seed"]:
        p.add_argument("--" + k, type=int)
    for k in ["scale", "shutter"]:
        p.add_argument("--" + k, type=float)
    for k in ["silent", "alpha", "replace"]:
        p.add_argument("--" + k, action="store_true")
    p.add_argument("--style", help="Scene ID from the styles command")
    p.add_argument("--sequence", help="JSON array of timed style shots")
    p.add_argument("--title")
    p.add_argument("--subtitle")
    p.add_argument("--palette", help="Five comma-separated hex RGB colors")
    p.add_argument("--speed", type=float, help="Style animation speed multiplier")
    p.add_argument("--music", choices=MUSIC)
    p.add_argument("--mode", choices=["2d", "2.5d", "3d", "hybrid"])
    p.add_argument("--quality", choices=["draft", "final", "master"])
    p.add_argument("--config", default="config.json")
    a = p.parse_args()
    if a.output == "setup":
        setup()
    elif a.output == "styles":
        for slug, info in catalog().items():
            print(
                f"{slug:18} {info['family']:15} {info['music']:10} {info.get('dimension', '2d'):5} {info['series']} / {info['name']}"
            )
    elif a.output == "verify":
        if not a.input:
            p.error("verify requires a video path")
        check(Path(a.input))
    else:
        render(a)


if __name__ == "__main__":
    main()
