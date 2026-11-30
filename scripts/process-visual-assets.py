"""
ExatasLab Visual Asset Processor (WebP 1280x720 + Chroma-Key RGBA Sprites)
Converts generated raw JPG/PNG artifacts into lean Web assets under public/.
"""

import os
import subprocess
import sys
import imageio_ffmpeg

ARTIFACT_DIR = r"C:\Users\rafae\.gemini\antigravity\brain\f478be39-41c7-4d45-bf6e-ca8fdb4e4c8f"
SCRATCH_DIR = os.path.join(ARTIFACT_DIR, "scratch")
REPO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

ILLUSTRATIONS = [
    (
        os.path.join(ARTIFACT_DIR, "bolt_stadium_raw_1795994155068.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "physics", "bolt-stadium.webp"),
    ),
    (
        os.path.join(ARTIFACT_DIR, "reference_avenue_raw_1795994184052.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "physics", "reference-avenue.webp"),
    ),
    (
        os.path.join(ARTIFACT_DIR, "pascal_studio_raw_1795994159903.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "physics", "pascal-studio.webp"),
    ),
    (
        os.path.join(ARTIFACT_DIR, "two_lamps_lab_raw_1795994162391.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "physics", "two-lamps-lab.webp"),
    ),
    (
        os.path.join(ARTIFACT_DIR, "projectile_parabola_raw_1795994185628.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "physics", "projectile-parabola.webp"),
    ),
    (
        os.path.join(ARTIFACT_DIR, "calc_studio_hero_raw_1795994202321.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "calc", "calc-studio-hero.webp"),
    ),
    (
        os.path.join(ARTIFACT_DIR, "epura_a4_sheet_raw_1795994208552.jpg"),
        os.path.join(REPO_DIR, "public", "illustrations", "gd", "epura-a4-sheet.webp"),
    ),
]

BOLT_SHEET = os.path.join(SCRATCH_DIR, "bolt_sheet_2x2.png")

SPRITES = [
    # 2x2 quadrants cropped in gait cycle order: TL (reach) -> TR (pass) -> BR (drive) -> BL (flight)
    (
        BOLT_SHEET,
        os.path.join(REPO_DIR, "public", "sprites", "bolt-run", "frame-1.png"),
        "crop=iw/2:ih/2:0:0,",
        "256:256",
        "0x00FF00:0.22:0.05",
    ),
    (
        BOLT_SHEET,
        os.path.join(REPO_DIR, "public", "sprites", "bolt-run", "frame-2.png"),
        "crop=iw/2:ih/2:iw/2:0,",
        "256:256",
        "0x00FF00:0.22:0.05",
    ),
    (
        BOLT_SHEET,
        os.path.join(REPO_DIR, "public", "sprites", "bolt-run", "frame-3.png"),
        "crop=iw/2:ih/2:iw/2:ih/2,",
        "256:256",
        "0x00FF00:0.22:0.05",
    ),
    (
        BOLT_SHEET,
        os.path.join(REPO_DIR, "public", "sprites", "bolt-run", "frame-4.png"),
        "crop=iw/2:ih/2:0:ih/2,",
        "256:256",
        "0x00FF00:0.22:0.05",
    ),
    (
        os.path.join(ARTIFACT_DIR, "bus_raw_1795994195324.jpg"),
        os.path.join(REPO_DIR, "public", "sprites", "bus-motion", "bus.png"),
        "",
        "384:216",
        "0x00FF00:0.24:0.06",
    ),
]


def run_ffmpeg(args):
    subprocess.run(
        [FFMPEG, "-y", "-hide_banner", "-loglevel", "error", *args],
        check=True,
    )


def main():
    for src, dst in ILLUSTRATIONS:
        if not os.path.exists(src):
            raise FileNotFoundError(f"Missing raw illustration: {src}")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        run_ffmpeg([
            "-i", src,
            "-vf", "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720",
            "-c:v", "libwebp",
            "-quality", "86",
            dst,
        ])
        kb = os.path.getsize(dst) // 1024
        print(f"OK WebP: {os.path.relpath(dst, REPO_DIR)} ({kb} KB)")

    for src, dst, pre_crop, scale, key in SPRITES:
        if not os.path.exists(src):
            raise FileNotFoundError(f"Missing raw sprite: {src}")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        vf = (
            f"{pre_crop}"
            f"format=rgba,"
            f"colorkey={key},"
            f"despill=green:mix=0.22:expand=0.04,"
            f"scale={scale}:force_original_aspect_ratio=decrease:flags=lanczos,"
            f"pad={scale}:(ow-iw)/2:(oh-ih)/2:color=0x00000000"
        )
        run_ffmpeg([
            "-i", src,
            "-vf", vf,
            "-frames:v", "1",
            "-c:v", "png",
            dst,
        ])
        kb = os.path.getsize(dst) // 1024
        print(f"OK Sprite RGBA: {os.path.relpath(dst, REPO_DIR)} ({kb} KB)")

    print("ALL VISUAL ASSETS PROCESSED!")


if __name__ == "__main__":
    main()
