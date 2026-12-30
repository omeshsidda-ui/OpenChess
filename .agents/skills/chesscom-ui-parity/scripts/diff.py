#!/usr/bin/env python3
"""Compute numeric pixel/channel diff metrics and optional visual heatmap overlay."""
import argparse
import json
import sys
from pathlib import Path

try:
    from PIL import Image, ImageChops, ImageStat
except ImportError:
    print(json.dumps({"error": "Pillow (PIL) is not installed"}))
    sys.exit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description="Compare OpenChess capture against reference PNG.")
    parser.add_argument("--ref", required=True, help="Path to reference PNG")
    parser.add_argument("--actual", required=True, help="Path to OpenChess capture PNG")
    parser.add_argument("--out", help="Optional output path for side-by-side + heatmap PNG")
    parser.add_argument("--threshold", type=int, default=18, help="Per-channel delta threshold (0-255)")
    args = parser.parse_args()

    ref_img = Image.open(args.ref).convert("RGB")
    act_img = Image.open(args.actual).convert("RGB")

    # Normalize height/width to actual capture dimensions for comparison.
    resized = False
    if ref_img.size != act_img.size:
        ref_cmp = ref_img.resize(act_img.size, Image.Resampling.LANCZOS)
        resized = True
    else:
        ref_cmp = ref_img

    diff = ImageChops.difference(ref_cmp, act_img)
    stat = ImageStat.Stat(diff)
    mean_abs_delta = sum(stat.mean) / 3.0

    # Compute percentage of pixels with max channel delta > threshold.
    diff_bytes = diff.tobytes()
    total_pixels = act_img.width * act_img.height
    changed_pixels = 0
    thresh = args.threshold
    for i in range(0, len(diff_bytes), 3):
        if (
            diff_bytes[i] > thresh
            or diff_bytes[i + 1] > thresh
            or diff_bytes[i + 2] > thresh
        ):
            changed_pixels += 1

    pct_changed = round((changed_pixels / max(total_pixels, 1)) * 100.0, 2)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        # Amplify diff 4x into a bright red/yellow heatmap over dimmed actual.
        boosted = diff.point(lambda p: min(255, p * 4))
        panel_w, panel_h = act_img.size
        canvas = Image.new("RGB", (panel_w * 3, panel_h))
        canvas.paste(ref_cmp, (0, 0))
        canvas.paste(act_img, (panel_w, 0))
        canvas.paste(boosted, (panel_w * 2, 0))
        canvas.save(out_path)

    print(
        json.dumps(
            {
                "ref": args.ref,
                "actual": args.actual,
                "refSize": list(ref_img.size),
                "actualSize": list(act_img.size),
                "resized": resized,
                "meanAbsDelta": round(mean_abs_delta, 2),
                "pctPixelsOverThreshold": pct_changed,
                "threshold": thresh,
                "diffImage": args.out or None,
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
