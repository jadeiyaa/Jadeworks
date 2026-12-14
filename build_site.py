"""Build the static Pages site without publishing source files or local tools."""
import hashlib
import json
import shutil
from pathlib import Path
from urllib.parse import unquote

from portfolio_server import FOLDERS, IMAGES, ROOT, VIDEOS, media_list

OUT = ROOT / "_site"
APP_FILES = (
    "index.html", "site.css", "landing.css", "gallery.css",
    "images.js", "mallard.js", "landing.js", "turntable.js", "gallery.js", "contact.js",
)
FONT_FILES = {".ttf", ".otf", ".woff", ".woff2"}
LICENSES = {"Fraunces.txt", "JosefinSans.txt", "OFL.txt", "LICENSE.txt"}
MEDIA = IMAGES | VIDEOS


def publish(relative):
    source = ROOT / relative
    if source.resolve() != source or not source.is_relative_to(ROOT):
        raise ValueError(f"Expected a local file: {relative}")
    target = OUT / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)


def copy_assets():
    for path in (ROOT / "assets").rglob("*"):
        relative = path.relative_to(ROOT)
        if not path.is_file() or any(part.startswith(".") for part in relative.parts):
            continue
        font = relative.parent == Path("assets/fonts") and (
            path.suffix.lower() in FONT_FILES or path.name in LICENSES
        )
        if path.suffix.lower() in MEDIA or font:
            publish(relative)


def build_artwork():
    # Folder names and order files drive the galleries. Match each title to its
    # optimized image, featured stars and optional turntable in the static app.
    source = (ROOT / "artwork.js").read_text(encoding="utf-8")
    artwork = json.loads(source.split("const artwork =", 1)[1].strip().removesuffix(";"))
    scanned = media_list()
    for category, key in (("VFX", "vfx"), ("Models", "modeling")):
        if not (ROOT / FOLDERS[category][0]).is_dir():
            continue
        known = {item["title"].casefold(): item for item in artwork[key]}
        projects = []
        for media in scanned[category]:
            if Path(unquote(media["image"])).name.startswith("."):
                continue
            name = media["name"]
            item = known.get(name.casefold(), {"title": name}).copy()
            if "image" not in item or not (OUT / unquote(item["image"])).is_file():
                item["image"] = media["image"]
                publish(unquote(media["image"]))
            if media["video"] and not Path(unquote(media["video"])).name.startswith("."):
                item["video"] = media["video"]
                publish(unquote(media["video"]))
            projects.append(item)
        artwork[key] = projects

    data = json.dumps(artwork, ensure_ascii=False, indent=2)
    (OUT / "artwork.js").write_text(f"const artwork = {data};\n", encoding="utf-8")


def version_page_assets():
    """Request a fresh copy when a linked file changes on GitHub Pages."""
    page = OUT / "index.html"
    html = page.read_text(encoding="utf-8")
    for path in OUT.rglob("*"):
        if not path.is_file() or path == page:
            continue
        name = path.relative_to(OUT).as_posix()
        if f'="{name}"' in html:
            version = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
            html = html.replace(f'="{name}"', f'="{name}?v={version}"')
    page.write_text(html, encoding="utf-8")


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for name in APP_FILES:
        publish(name)
    if (ROOT / "CNAME").is_file():
        publish("CNAME")
    copy_assets()
    build_artwork()
    version_page_assets()
    (OUT / ".nojekyll").touch()


if __name__ == "__main__":
    build()
