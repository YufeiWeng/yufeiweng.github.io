"""Use an independent 0..7 pretraining task. Test only on MNIST test 8s and 9s."""
import argparse
import base64
import json
from pathlib import Path
import torch
from torch import nn
from torch.nn import functional as F
from mnist import load_data, network

OUT = Path(__file__).resolve().parents[1] / 'media' / 'transfer.json'
SIZES = [1, 5, 20, 100]


def train(archive):
    torch.manual_seed(320)
    (x, y), (xt, yt) = load_data(archive)
    first = (y < 8).nonzero().flatten()[:20000]
    model = network()
    model[-1] = nn.Linear(784, 8)
    opt = torch.optim.Adam(model.parameters(), lr=.003)
    for _ in range(4):
        for order in torch.randperm(len(first)).split(128):
            idx = first[order]
            opt.zero_grad()
            F.cross_entropy(model(x[idx]), y[idx]).backward()
            opt.step()

    test = (yt >= 8).nonzero().flatten()
    a, b = xt[test], yt[test] - 8
    for p in model.parameters():
        p.requires_grad_(False)
    with torch.no_grad():
        features = model[:-1](a)
    # Display the first two test cases of each kind, not a fresh score estimate.
    samples = []
    preview = [int(i) for k in (0, 1) for i in (b == k).nonzero().flatten()[:2]]
    for i in preview:
        maps = features[i]
        maps = (maps / maps.max() * 255).round().byte()
        samples.append(dict(index=int(test[i]), label=int(b[i]+8),
                            pixels=base64.b64encode((a[i]*255).round().byte().numpy().tobytes()).decode(),
                            maps=base64.b64encode(maps.numpy().tobytes()).decode()))
    results = []
    for seed in range(5):
        gen = torch.Generator().manual_seed(765 + seed)
        pools = []
        for digit in (8, 9):
            ids = (y == digit).nonzero().flatten()
            pools.append(ids[torch.randperm(len(ids), generator=gen)[:100]])
        trials = []
        for n in SIZES:
            idx = torch.cat([pool[:n] for pool in pools])
            trial = dict(n=n, results=[])
            # Same head initialization and training schedule across all three runs.
            for mode in ('scratch', 'random', 'transfer'):
                torch.manual_seed(500 + seed)
                trunk = network()[:-1] if mode != 'transfer' else model[:-1]
                torch.manual_seed(100 + seed)
                head = nn.Linear(784, 2)
                if mode == 'scratch':
                    net = nn.Sequential(trunk, head)
                    u, v = x[idx], a
                else:
                    net = head
                    with torch.no_grad():
                        u, v = trunk(x[idx]), trunk(a)
                opt = torch.optim.Adam(net.parameters(), lr=.003)
                for _ in range(40):
                    opt.zero_grad()
                    F.cross_entropy(net(u), y[idx]-8).backward()
                    opt.step()
                with torch.no_grad():
                    pred = net(v).argmax(1)
                trial['results'].append(dict(correct=int((pred == b).sum()),
                                             answers=(pred[preview]+8).tolist()))
            trials.append(trial)
        results.append(trials)
        print(seed, [[o['correct'] for o in t['results']] for t in trials], flush=True)
    OUT.write_text(json.dumps(dict(samples=samples, count=len(test), trials=results),
                              separators=(',', ':'))+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    train(parser.parse_args().archive)
