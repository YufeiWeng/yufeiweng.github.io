"""Reproduce the two static cat experiments using OpenCV Zoo's YOLOX-s."""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'media'
DIGEST = 'c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063'
CAT = 15  # COCO's zero-based class index in this model
SIDE = 640


def predict(model, image):
    w, h = image.size
    k = SIDE / max(w, h)
    tw, th = int(w * k), int(h * k)
    tile = np.full((SIDE, SIDE, 3), 114, dtype=np.float32)
    tile[:th, :tw] = image.resize((tw, th), Image.Resampling.BILINEAR)
    x = tile.transpose(2, 0, 1)[None]
    pred = model.run(None, {model.get_inputs()[0].name: x})[0][0]
    assert pred.shape == (8400, 85)
    rows, offset = [], 0
    for stride in (8, 16, 32):
        n = SIDE // stride
        for j, row in enumerate(pred[offset:offset + n*n]):
            score = float(row[4] * row[5 + CAT])
            if score < 0.01 or np.argmax(row[5:]) != CAT:
                continue
            center = (row[:2] + [j % n, j // n]) * stride
            radius = np.exp(row[2:4]) * stride / 2
            # Coordinates in the source image, clamped to the visible rectangle.
            a = np.clip(np.r_[center - radius, center + radius] / [tw, th, tw, th], 0, 1)
            if np.any(a[:2] >= a[2:]):
                continue
            rect = np.round(a * [w, h, w, h], 3).tolist()
            rows.append(dict(box=rect, score=round(score, 7), stride=stride,
                             cell=[j % n, j // n], obj=round(float(row[4]), 6),
                             cat=round(float(row[5 + CAT]), 6)))
        offset += n*n
    return dict(width=w, height=h, scaled=[tw, th],
                candidates=sorted(rows, key=lambda item: -item['score']))


if __name__ == '__main__':
    path = Path(sys.argv[1])
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Expected the OpenCV Zoo November 2022 YOLOX-s ONNX file.')
    model = ort.InferenceSession(str(path), providers=['CPUExecutionProvider'])
    garden = Image.open(ROOT / 'courtyard.webp').convert('RGB')
    data = predict(model, garden)
    data['curtain'] = []
    # An opaque strip advances over the right edge. Never alter the original sample.
    for x in range(1512, 1090, -12):
        frame = garden.copy()
        frame.paste((128, 128, 128), (x, 0, frame.width, frame.height))
        found = predict(model, frame)['candidates']
        data['curtain'].append([x, *[[e['score'], *e['box']] for e in found if e['score'] >= 0.05]])
    (ROOT / 'detection.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
