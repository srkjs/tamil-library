#!/usr/bin/env python3
import concurrent.futures
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

BOOKS_DIR = Path("/Users/srkjs/Documents/GitHub/tamil-books")
APP_DIR = Path("/Users/srkjs/Documents/GitHub/tamil-library")
PUBLIC_DIR = APP_DIR / "public"
COVERS_DIR = PUBLIC_DIR / "covers"
CATALOG_PATH = PUBLIC_DIR / "catalog.json"

SPINE_COLORS = [
    "#8B3A3A",  # Terracotta / Burgundy
    "#2F4F4F",  # Deep Slate Green
    "#3B4D6B",  # Classic Navy
    "#8C6239",  # Warm Ochre / Leather
    "#4A5D4E",  # Sage Olive
    "#6B3A5B",  # Deep Plum
    "#9E5B40",  # Rust
    "#2C3E50",  # Midnight Ink
    "#5C4B51",  # Muted Mauve
    "#3D5A58",  # Teal Pine
]


def clean_title(filename: str, author: str) -> str:
    name = re.sub(r"\.pdf$", "", filename, flags=re.IGNORECASE)
    # Strip trailing " By <Author>" or " by <Author>"
    name = re.sub(r"\s+by\s+" + re.escape(author) + r"$", "", name, flags=re.IGNORECASE)
    name = re.sub(r"\s+by\s+.*$", "", name, flags=re.IGNORECASE)
    return name.strip()


def make_id(rel_path: str) -> str:
    return hashlib.sha1(rel_path.encode("utf-8")).hexdigest()[:12]


def generate_cover(task):
    pdf_path, out_path = task
    if out_path.exists() and out_path.stat().st_size > 0:
        return True
    try:
        subprocess.run(
            ["sips", "-s", "format", "jpeg", "-s", "formatOptions", "72", "-Z", "360", str(pdf_path), "--out", str(out_path)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=15,
        )
        return out_path.exists()
    except Exception:
        return False


def main():
    COVERS_DIR.mkdir(parents=True, exist_ok=True)
    books = []
    tasks = []

    for author_dir in sorted(BOOKS_DIR.iterdir()):
        if not author_dir.is_dir() or author_dir.name.startswith("."):
            continue
        author = author_dir.name
        for pdf_path in sorted(author_dir.glob("*.pdf")):
            rel_path = f"{author}/{pdf_path.name}"
            book_id = make_id(rel_path)
            cover_path = COVERS_DIR / f"{book_id}.jpg"
            tasks.append((pdf_path, cover_path))

            color_idx = int(book_id[:4], 16) % len(SPINE_COLORS)
            books.append({
                "id": book_id,
                "title": clean_title(pdf_path.name, author),
                "author": author,
                "fileName": pdf_path.name,
                "relativePath": rel_path,
                "coverUrl": f"./covers/{book_id}.jpg",
                "sizeBytes": pdf_path.stat().st_size,
                "spineColor": SPINE_COLORS[color_idx],
            })

    print(f"Found {len(books)} books. Generating covers...")
    ok = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for res in pool.map(generate_cover, tasks):
            if res:
                ok += 1

    print(f"Generated {ok}/{len(books)} covers.")
    with open(CATALOG_PATH, "w", encoding="utf-8") as f:
        json.dump({"books": books}, f, ensure_ascii=False, indent=2)
    print(f"Wrote {CATALOG_PATH}")


if __name__ == "__main__":
    main()
