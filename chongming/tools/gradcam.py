"""Chapter 26: exact Grad-CAM at SqueezeNet concat7, followed by 49 occlusion runs."""
from pathlib import Path
import argparse
import json

import numpy as np
import onnx
from PIL import Image
from cnn import MEDIA, session, forward


def build(model):
    net = session(model)  # checks the original ONNX SHA-256
    image = np.array(Image.open(MEDIA/'cnn-input.png').convert('RGB'))
    p, layers = forward(net, image)
    params = {v.name: onnx.numpy_helper.to_array(v) for v in onnx.load(model).graph.initializer}
    W = params['squeezenet0_conv25_weight'][:, :, 0, 0].astype(np.float64)
    B = params['squeezenet0_conv25_bias']
    features = layers[-2].astype(np.float64)
    N = 13 * 13
    assert features.shape == (512, 13, 13)
    maps = []
    for k in [285, 282, 281]:
        # z_k = mean(ReLU(W_k @ A + b_k)). Dropout is inactive at inference.
        pre = np.einsum('i,ihw->hw', W[k], features) + B[k]
        np.testing.assert_allclose(np.maximum(pre, 0), layers[-1][k], atol=0.0002)
        grad = W[k, :, None, None] * (pre > 0) / N
        weights = grad.mean((1, 2))
        contrib = weights[:, None, None] * features
        heat = np.maximum(contrib.sum(0), 0)
        assert heat.max() > 0
        def unit(grid):
            return np.rint(100*grid/grid.max()).astype(int).flatten().tolist()
        indexes = np.argsort(contrib.sum((1, 2)))[-3:][::-1]
        channels = [dict(number=int(i)+1, strength=round(weights[i]*1e5, 4), grid=unit(features[i])) for i in indexes]
        maps.append(dict(label=k, probability=round(float(p[k])*100, 4), heat=unit(heat), peak=int(heat.argmax()), channels=channels))
        print(k, maps[-1]['probability'], np.unravel_index(heat.argmax(),heat.shape),indexes+1)
    def score(photo):
        _, out = forward(net,photo)
        return round(float(out[-1][285].mean()), 3)
    # 48 x 48 patch, 7 stops along each axis including both edges.
    starts = np.rint(np.linspace(0,176,7)).astype(int).tolist()
    masked = []
    for y in starts:
        for x in starts:
            copy = image.copy()
            copy[y:y+48,x:x+48] = 128
            masked.append(score(copy))
    print(score(image), np.array(masked).reshape(7,7))
    return dict(maps=maps, original=score(image), scores=masked, starts=starts)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('model', type=Path)
    results = build(parser.parse_args().model)
    (MEDIA/'gradcam.json').write_text(json.dumps(results,separators=(',',':'))+'\n')
