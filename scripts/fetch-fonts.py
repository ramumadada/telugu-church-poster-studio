"""Fetch authentic SIL OFL 1.1 Telugu TTFs from google/fonts and convert to full-glyph WOFF2."""
from __future__ import annotations

import importlib.util
import io
import subprocess
import sys
import types
import urllib.request
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT_DIR = Path(__file__).resolve().parent.parent
TMP_FONTS_DIR = ROOT_DIR / "tmp" / "raw-fonts"
OUT_FONTS_DIR = ROOT_DIR / "public" / "fonts"

SOURCES = {
    "AnekTelugu-VF.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/anektelugu/AnekTelugu%5Bwdth%2Cwght%5D.ttf",
    "NotoSansTelugu-VF.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstelugu/NotoSansTelugu%5Bwdth%2Cwght%5D.ttf",
    "Ramabhadra-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/ramabhadra/Ramabhadra-Regular.ttf",
    "Mandali-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/mandali/Mandali-Regular.ttf",
    "Peddana-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/peddana/Peddana-Regular.ttf",
}

REQUIRED_CODEPOINTS = (0x0C05, 0x0C15, 0x0C4D, 0x0C36, 0x0C30, 0x0041, 0x0061)


def ensure_brotli() -> None:
    if importlib.util.find_spec("brotli") or importlib.util.find_spec("brotlicffi"):
        return

    def _node_brotli(op: str, data: bytes) -> bytes:
        js = (
            'const z=require("zlib"),c=[];'
            'process.stdin.on("data",d=>c.push(d));'
            'process.stdin.on("end",()=>{'
            'const b=Buffer.concat(c);'
            'process.stdout.write(process.argv[1]==="c"'
            '?z.brotliCompressSync(b,{params:{[z.constants.BROTLI_PARAM_MODE]:z.constants.BROTLI_MODE_FONT,[z.constants.BROTLI_PARAM_QUALITY]:11}})'
            ':z.brotliDecompressSync(b))});'
        )
        res = subprocess.run(["node", "-e", js, op], input=data, capture_output=True, check=True)
        return res.stdout

    shim = types.ModuleType("brotli")
    shim.MODE_FONT = 2  # type: ignore[attr-defined]
    shim.MODE_TEXT = 1  # type: ignore[attr-defined]
    shim.compress = lambda data, mode=2: _node_brotli("c", data)  # type: ignore[attr-defined]
    shim.decompress = lambda data: _node_brotli("d", data)  # type: ignore[attr-defined]
    sys.modules["brotli"] = shim


def download_file(url: str, dest: Path) -> Path:
    if dest.exists() and dest.stat().st_size > 15_000:
        print(f"Using cached {dest.name} ({dest.stat().st_size} bytes)")
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "telugu-church-poster-studio/1.0"})
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = resp.read()
    if len(data) < 15_000:
        raise RuntimeError(f"Downloaded font {url} unexpectedly small ({len(data)} bytes)")
    dest.write_bytes(data)
    print(f"Downloaded {dest.name} ({len(data)} bytes)")
    return dest


def save_woff2(font: TTFont, out_path: Path) -> None:
    cmap = font.getBestCmap() or {}
    missing = [hex(cp) for cp in REQUIRED_CODEPOINTS if cp not in cmap]
    if missing:
        raise RuntimeError(f"{out_path.name} missing required codepoints: {missing}")

    telugu_count = sum(1 for cp in cmap if 0x0C00 <= cp <= 0x0C7F)
    if telugu_count < 70:
        raise RuntimeError(f"{out_path.name} has too few Telugu glyphs ({telugu_count})")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    buf = io.BytesIO()
    font.save(buf)
    raw = buf.getvalue()
    if raw[:4] != b"wOF2":
        raise RuntimeError(f"{out_path.name} invalid WOFF2 header: {raw[:4]!r}")
    out_path.write_bytes(raw)
    print(
        f"Wrote {out_path.name}: {len(raw)} bytes "
        f"({telugu_count} Telugu codepoints, {len(cmap)} total codepoints)"
    )


def instantiate_and_convert(vf_path: Path, out_regular: Path, out_bold: Path) -> None:
    for weight, out_path in ((400, out_regular), (700, out_bold)):
        vf = TTFont(vf_path)
        axes = {a.axisTag: a for a in vf["fvar"].axes} if "fvar" in vf else {}
        limits: dict[str, float] = {}
        if "wght" in axes:
            limits["wght"] = float(weight)
        if "wdth" in axes:
            limits["wdth"] = 100.0
        static_font = instantiateVariableFont(vf, limits) if limits else vf
        save_woff2(static_font, out_path)


def main() -> None:
    ensure_brotli()

    downloaded: dict[str, Path] = {}
    for filename, url in SOURCES.items():
        downloaded[filename] = download_file(url, TMP_FONTS_DIR / filename)

    instantiate_and_convert(
        downloaded["AnekTelugu-VF.ttf"],
        OUT_FONTS_DIR / "AnekTelugu-Regular.woff2",
        OUT_FONTS_DIR / "AnekTelugu-Bold.woff2",
    )
    instantiate_and_convert(
        downloaded["NotoSansTelugu-VF.ttf"],
        OUT_FONTS_DIR / "NotoSansTelugu-Regular.woff2",
        OUT_FONTS_DIR / "NotoSansTelugu-Bold.woff2",
    )

    for static_name in ("Ramabhadra-Regular", "Mandali-Regular", "Peddana-Regular"):
        font = TTFont(downloaded[f"{static_name}.ttf"])
        save_woff2(font, OUT_FONTS_DIR / f"{static_name}.woff2")

    print("All 7 Telugu+Latin WOFF2 fonts created successfully.")


if __name__ == "__main__":
    main()
