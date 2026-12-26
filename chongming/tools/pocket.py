"""Measure symmetric per-tensor int8 storage on the chapter 5 FP32 digit CNN.
Inference uses reconstructed float32 tensors. No integer execution is assumed.
"""
import argparse
import base64
import json
from pathlib import Path
import numpy as np
import torch
from mnist import load_data, network

DATA = Path(__file__).resolve().parents[1] / 'media'


@torch.no_grad()
def export(archive):
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    (_, _), (x, y) = load_data(archive)
    source = json.loads((DATA / 'mnist.json').read_text())
    weights = source['snapshots'][-1]['weights']
    flat = np.frombuffer(base64.b64decode(weights), dtype='<f4').copy()
    a, b = network().eval(), network().eval()
    pos = 0
    packed = bytearray()
    for pa, pb in zip(a.parameters(), b.parameters()):
        size = pa.numel()
        v = flat[pos:pos+size]
        pos += size
        scale = np.float32(abs(v).max() / 127)
        q = np.clip(np.rint(v/scale), -127, 127).astype(np.int8)
        packed.extend(np.asarray(scale, dtype='<f4').tobytes())
        packed.extend(q.tobytes())
        pa.copy_(torch.from_numpy(v).reshape_as(pa))
        pb.copy_(torch.from_numpy(q * scale).reshape_as(pb))
    assert pos == len(flat)
    def predict(net):
        return torch.cat([net(batch).argmax(1) for batch in x.split(256)])
    original, small = predict(a), predict(b)
    score = [int((p == y).sum()) for p in (original, small)]
    assert score[0] == source['snapshots'][-1]['correct']
    changed = (small != original).nonzero().flatten().tolist()
    samples = []
    for i in [0, 2, *changed[:2]]:
        pixels = (x[i]*255).round().byte().numpy().tobytes()
        samples.append(dict(index=i, label=int(y[i]), data=base64.b64encode(pixels).decode(),
                            predictions=[int(original[i]), int(small[i])]))
    result = dict(weights=weights, packed=base64.b64encode(packed).decode(),
                  score=score, count=len(y), changed=len(changed), samples=samples)
    (DATA/'pocket.json').write_text(json.dumps(result,separators=(',', ':'))+'\n')
    print(len(flat), len(packed), score, len(changed), [(s['index'],s['label'],s['predictions']) for s in samples])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    export(parser.parse_args().archive)
