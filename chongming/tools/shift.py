"""Reproduce the two controlled MNIST runs for chapters 19 and 20.
Use the archive and CNN from mnist.py. Python 3.12, torch 2.6.0 CPU.
"""
from pathlib import Path
import argparse
import json
from base64 import b64encode

import torch
from torch.nn import functional as F
from mnist import load_data, network

OUT = Path(__file__).resolve().parents[1] / 'media'


def patch(x):
    # Round once so the browser receives identical 20x20 8-bit pixels.
    return (F.interpolate(x, 20, mode='area') * 255).round() / 255


def place(x, dx):
    y = torch.zeros(len(x), 1, 28, 28)
    index = (torch.arange(20) + 4 + dx[:, None]).view(-1, 1, 1, 20)
    y[:, :, 4:24].scatter_(3, index.expand_as(x), x)
    return y.contiguous(memory_format=torch.channels_last)


def train(x, y, jitter):
    torch.manual_seed(186)
    model = network().to(memory_format=torch.channels_last)
    opt = torch.optim.Adam(model.parameters(), lr=.003)
    shifts = torch.Generator().manual_seed(7)
    for _ in range(5):
        for idx in torch.randperm(len(y)).split(128):
            dx = torch.randint(-4, 5, (len(idx),), generator=shifts)
            opt.zero_grad()
            loss = F.cross_entropy(model(place(x[idx], dx if jitter else dx * 0)), y[idx])
            loss.backward()
            opt.step()
    return model.eval()


@torch.no_grad()
def export(model, x, y, jitter):
    params = torch.cat([p.flatten() for p in model.parameters()]).numpy().astype('<f4')
    cases = {}
    guesses = []
    for dx in range(-4, 5):
        pred = torch.cat([model(place(batch, torch.full((len(batch),), dx)))
                          for batch in x.split(256)]).argmax(1)
        guesses.append(pred)
        cases[dx] = int((pred == y).sum())
    record = dict(weights=b64encode(params).decode(), correct=cases, count=len(y))
    if not jitter:
        record['samples'] = []
        for i in [0, 1, 2, 18]:
            pixels = (x[i] * 255).round().byte().numpy().tobytes()
            record['samples'].append(dict(index=i, label=int(y[i]), predictions=[int(g[i]) for g in guesses],
                                          data=b64encode(pixels).decode()))
    filename = 'jitter.json' if jitter else 'shift.json'
    (OUT / filename).write_text(json.dumps(record, separators=(',', ':')) + '\n')
    print(filename, cases)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    parser.add_argument('--jitter', action='store_true')
    args = parser.parse_args()
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    (train_x, train_y), (test_x, test_y) = load_data(args.archive)
    net = train(patch(train_x[:12000]), train_y[:12000], args.jitter)
    export(net, patch(test_x), test_y, args.jitter)
