"""Audit top-label confidence using chapter 19's frozen, center-only MNIST CNN.

No parameter updates. The split is by original image, before making translations.
The calibration half supplies the empirical accuracy within each confidence bin.
The other half is used only to check those estimates, with and without a shift.
"""
import argparse
from base64 import b64decode
import json
from pathlib import Path

import numpy as np
import torch

from mnist import load_data, network
from shift import patch, place

MEDIA = Path(__file__).resolve().parents[1] / 'media'
CUTS = (0, .70, .90, .99)


def summarize(rows, confidence, right):
    groups = []
    for low, high in zip(CUTS, (*CUTS[1:], 2.0)):
        ids = rows[(confidence[rows] >= low) & (confidence[rows] < high)]
        assert len(ids)
        groups.append(dict(n=len(ids), correct=int(right[ids].sum()),
                           mean=round(100 * confidence[ids].mean().item(), 6)))
    assert sum(g['n'] for g in groups) == len(rows)
    return groups


@torch.no_grad()
def measure(archive):
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    (_, _), (x, y) = load_data(archive)
    source = json.loads((MEDIA/'shift.json').read_text())
    model = network().eval()
    flat = np.frombuffer(b64decode(source['weights']), dtype='<f4').copy()
    torch.nn.utils.vector_to_parameters(torch.from_numpy(flat), model.parameters())
    images = patch(x)
    sample = source['samples'][0]
    index = sample['index']
    assert sample['label'] == int(y[index])
    assert b64decode(sample['data']) == (images[index]*255).round().byte().numpy().tobytes()
    order = torch.randperm(len(y), generator=torch.Generator().manual_seed(23))
    first, second = order.chunk(2)
    assert len(first) == len(second) == 5000 and index in second
    out = dict(cuts=[round(c*100) for c in CUTS], offset=3, sample=[], second=[])
    for dx in range(5):
        inputs = place(images, torch.full((len(images),), dx))
        scores = torch.cat([model(batch) for batch in inputs.split(256)]).double().softmax(1)
        conf, guess = scores.max(1)
        right = guess == y
        assert int(right.sum()) == source['correct'][str(dx)]
        out['sample'].append([round(v*100, 6) for v in scores[index].tolist()])
        if dx == out['offset']:
            out['first'] = summarize(first, conf, right)
            # One bit per image, in the randomized order, for the reveal animation.
            ids = first[conf[first] >= CUTS[-1]]
            out['marks'] = ''.join('1' if v else '0' for v in right[ids].tolist())
        out['second'].append(summarize(second, conf, right))
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    parser.add_argument('--out', type=Path, default=MEDIA/'confidence.json')
    args = parser.parse_args()
    result = measure(args.archive)
    args.out.write_text(json.dumps(result, separators=(',', ':'))+'\n')
    print('Calibration', result['first'])
    print('Evaluation', result['second'][result['offset']])
    print('High confidence by position', [groups[-1] for groups in result['second']])
