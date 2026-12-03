"""Rebuild the public ZIP after editing a lab mark, fact sheet, or credit."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

public = Path(__file__).resolve().parents[1] / "public"
files = ["press/lab-facts.txt", "press/artwork-credits.txt",
         "brand/rair-wordmark.svg", "brand/rair-wordmark-white.svg",
         "brand/rair-avatar.svg", "brand/rair-avatar-white.svg",
         "brand/rair-wordmark.png", "brand/rair-avatar.png"]
with ZipFile(public / "press/rair-press-kit.zip", "w") as archive:
    for name in files:
        path = public / name
        entry = ZipInfo(path.name)
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
