"""Train and export the small, standalone digit CNN used by chapter five.

Run with the Keras MNIST archive, not a downloaded model. The three snapshots
use the same architecture, training run and held-out test split. Four test images
are included, unchanged (MNIST, LeCun & Cortes, CC BY-SA 3.0 per Keras).
See README.md for the data source, attribution and environment.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

ARCHIVE_SHA256 = '731c5ac602752760c8e48fbffcf8c3b850d9dc2a2aedcf2cc48468fc17b673d1'
EXPORT = Path(__file__).resolve().parents[1] / 'media' / 'mnist.json'
BATCH = 256
EPOCHS = 8


def network():
    return nn.Sequential(
        nn.Conv2d(1, 8, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Conv2d(8, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
        nn.Flatten(), nn.Linear(16 * 7 * 7, 10)
    )


def load_data(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != ARCHIVE_SHA256:
        raise ValueError('Expected the original Keras mnist.npz')
    with np.load(path, allow_pickle=False) as data:
        def split(name):
            x = torch.from_numpy(data['x_' + name]).unsqueeze(1).float() / 255
            y = torch.from_numpy(data['y_' + name]).long()
            return x.contiguous(memory_format=torch.channels_last), y
        return split('train'), split('test')


def augment(x):
    # Vary angle, position, size and stroke weight only on training images.
    r = torch.rand(5, len(x))
    angle = (r[0] - .5) * .4
    scale = .92 + .16 * r[1]
    c, s = angle.cos() * scale, angle.sin() * scale
    matrix = torch.stack([c, -s, (r[2] - .5) * .2, s, c, (r[3] - .5) * .2], 1)
    grid = F.affine_grid(matrix.view(-1, 2, 3), x.size(), align_corners=False)
    x = F.grid_sample(x, grid, align_corners=False)
    x = torch.lerp(x, F.max_pool2d(x, 3, stride=1, padding=1),
                   (r[4] - .65).clamp(min=0).view(-1, 1, 1, 1) * 2)
    return x.contiguous(memory_format=torch.channels_last)


@torch.no_grad()
def snapshot(net, test, seen):
    x, y = test
    guesses = torch.cat([net(batch).argmax(1) for batch in x.split(BATCH)])
    # Row-major output channel, input channel, kernel row, kernel column.
    weights = torch.cat([w.flatten() for w in net.parameters()]).numpy().astype('<f4')
    correct = int((guesses == y).sum())
    print(f'{seen} training examples processed, {correct}/{len(y)} test digits correct')
    return dict(seen=seen, correct=correct,
                weights=base64.b64encode(weights.tobytes()).decode('ascii'))


def train(path):
    torch.set_num_threads(4)
    torch.use_deterministic_algorithms(True)
    torch.manual_seed(51)
    (x, y), test = load_data(path)
    net = network().to(memory_format=torch.channels_last)
    optimizer = torch.optim.Adam(net.parameters(), lr=.003)
    records = [snapshot(net, test, 0)]
    seen = 0
    for epoch in range(EPOCHS):
        if epoch == 6:
            optimizer.param_groups[0]['lr'] = .001
        for idx in torch.randperm(len(y)).split(BATCH):
            optimizer.zero_grad()
            loss = F.cross_entropy(net(augment(x[idx])), y[idx])
            loss.backward()
            optimizer.step()
            seen += len(idx)
            if seen == 1024:
                records.append(snapshot(net, test, seen))
        print(f'epoch {epoch + 1}/{EPOCHS} complete')
    records.append(snapshot(net, test, seen))
    # Select two matches and two mismatches for teaching, never for scoring.
    samples = []
    for index in (2, 0, 2018, 3808):
        pixels = (test[0][index] * 255).byte().numpy().tobytes()
        samples.append(dict(index=index, label=int(test[1][index]),
                            pixels=base64.b64encode(pixels).decode('ascii')))
    return dict(testSize=len(test[1]), snapshots=records, samples=samples)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('archive', type=Path)
    args.add_argument('--out', type=Path, default=EXPORT)
    options = args.parse_args()
    options.out.write_text(json.dumps(train(options.archive), separators=(',', ':')) + '\n')
