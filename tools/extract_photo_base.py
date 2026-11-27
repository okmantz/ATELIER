#!/usr/bin/env python3
"""
Turns a studio product photo (garment on a plain backdrop) into a *neutral shading map* that ATELIER can tint
to any colour at runtime.

  python3 tools/extract_photo_base.py photo.png masks/jacket.png public/catalog-photos/jacket.webp

  R = fabric shading, normalised 0..255 (folds, weave, sheen)
  G = "stays white" mask (shirt cuffs, pocket square)
  B = copy of R
  A = cut-out mask

The mask can come from any tool (GrabCut, Photoshop, remove.bg…): white = garment, black = background.
Drop the result into public/catalog-photos/<kind>.webp where <kind> is a garment kind from src/catalog/art/index.ts
(blazer, waistcoat, dressTrousers, …) and the catalogue switches to the photo automatically.
"""
import sys
import cv2
import numpy as np
from PIL import Image


def main(photo, mask_path, out, crop=None, accent_threshold=135):
    im = cv2.imread(photo)
    if crop:
        x0, y0, x1, y1 = crop
        im = im[y0:y1, x0:x1]
    mask = cv2.imread(mask_path, 0)
    assert mask.shape[:2] == im.shape[:2], 'mask and photo must be the same size (after cropping)'
    y = (0.114 * im[:, :, 0] + 0.587 * im[:, :, 1] + 0.299 * im[:, :, 2]).astype(np.float32)
    inside = mask > 127
    accent = ((y > accent_threshold) & inside).astype(np.uint8)
    accent = cv2.dilate(accent, np.ones((3, 3), np.uint8))
    shade_px = y[inside & (accent == 0)]
    lo, hi = np.percentile(shade_px, 0.8), np.percentile(shade_px, 99.6)
    s = np.clip((y - lo) / (hi - lo), 0, 1)
    s[accent > 0] = 1.0
    # slight denoise that keeps the weave but removes compression speckle
    s = cv2.bilateralFilter(s.astype(np.float32), 5, 0.06, 3)
    a = cv2.erode(mask, np.ones((3, 3), np.uint8))
    a = cv2.GaussianBlur(a, (0, 0), 0.9)
    ys, xs = np.where(a > 8)
    box = (xs.min() - 6, ys.min() - 6, xs.max() + 7, ys.max() + 7)
    rgba = np.dstack([s * 255, accent * 255, s * 255, a]).astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA').crop(box)
    img.save(out, 'WEBP', lossless=True, quality=100, method=6)
    print(out, img.size)


if __name__ == '__main__':
    main(*sys.argv[1:4])
