"""Build the real model readouts for chapter 5. See README for model URL and environment.

Only the CC0 input, selected responses and score tables go into the page.
The input graph is verified before loading. Never fetch a model in the reader.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from PIL import Image

MEDIA = Path(__file__).resolve().parents[1] / 'media'
MODEL_SHA = '1eeff551a67ae8d565ca33b572fc4b66e3ef357b0eb2863bb9ff47a918cc4088'
STAGES = [
    ('squeezenet0_relu0_fwd', [1, 2, 16]),
    ('squeezenet0_concat2', [201, 246, 127]),
    ('squeezenet0_concat7', [333, 322, 406]),
    ('squeezenet0_relu25_fwd', [285, 282, 281]),
]
CATS = slice(281, 286)  # five domestic cat classes in ILSVRC 2012 order


def session(weights):
    raw = weights.read_bytes()
    if hashlib.sha256(raw).hexdigest() != MODEL_SHA:
        raise ValueError('Expected ONNX Model Zoo squeezenet1.1-7.onnx')
    m = onnx.load_from_string(raw)
    for name, _ in STAGES:
        m.graph.output.append(onnx.helper.make_tensor_value_info(name, onnx.TensorProto.FLOAT, None))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return ort.InferenceSession(m.SerializeToString(), options, providers=['CPUExecutionProvider'])


def forward(net, photo):
    x = (photo / 255. - [.485, .456, .406]) / [.229, .224, .225]
    feed = {'data': x.transpose(2, 0, 1)[None].astype(np.float32)}
    raw, *maps = net.run(None, feed)
    logits = raw[0]
    # This network averages the final 13 x 13 responses before softmax.
    np.testing.assert_allclose(logits, maps[-1][0].mean((1, 2)), atol=.0001)
    p = np.exp(logits - logits.max())
    return p / p.sum(), [layer[0] for layer in maps]


def pct(n):
    return round(float(n) * 100, 4)


def measure(net, image, box=None):
    photo = image.copy()
    if box:
        x, y, width, height = box
        photo[y:y+height, x:x+width] = 128
    p, _ = forward(net, photo)
    return [pct(p[CATS].sum()), int(p.argmax()), pct(p.max())], [pct(n) for n in p[CATS]]


def activations(net, image):
    _, outputs = forward(net, image)
    groups = []
    for (name, indices), maps in zip(STAGES, outputs):
        channels = []
        for i in indices:
            grid = maps[i]
            assert grid.min() >= 0 and grid.max() > 0
            values = np.rint(255 * (grid / grid.max())).astype(np.uint8)
            channels.append(dict(index=i, pixels=base64.b64encode(values).decode('ascii')))
        groups.append(dict(name=name, size=maps.shape[1], total=maps.shape[0], channels=channels))
    return groups


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('weights', type=Path)
    args = ap.parse_args()
    net = session(args.weights)
    source = Image.open(MEDIA / 'cat-reference.png').convert('RGB')
    assert source.size == (448, 288)
    cropped = source.crop((80, 0, 368, 288)).resize((224, 224), Image.Resampling.BILINEAR)
    cropped.save(MEDIA / 'cnn-input.png')
    image = np.asarray(cropped)
    origin, breakdown = measure(net, image)
    bands = [measure(net, image, (0, y, 224, 64)) for y in range(161)]
    squares = [[measure(net, image, (x, y, 144, 144))[0]
                for x in range(0, 81, 4)] for y in range(0, 81, 4)]
    data = dict(origin=origin, bands=[b[0] for b in bands], squares=squares,
                split=[breakdown, bands[160][1], bands[52][1]], stages=activations(net, image))
    (MEDIA / 'cnn.json').write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf-8')
    print('Original, whiskers, eyes, center', origin, bands[160][0], bands[52][0], squares[10][10])
    print('Class scores', data['split'])


if __name__ == '__main__':
    main()
