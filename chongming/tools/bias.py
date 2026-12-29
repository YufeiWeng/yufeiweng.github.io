"""Paired contrast test for chapter 28. Reuses the ch. 19 training procedure."""
from pathlib import Path
import argparse
import base64
import json
import torch
import numpy as np
from mnist import load_data, network
from shift import train, patch, place

OUT = Path(__file__).resolve().parents[1] / 'media'


def faded(x):
    return (x * 255 * .35).round() / 255


@torch.no_grad()
def stats(net, images, labels):
    scores = torch.cat([net(batch) for batch in images.split(256)]).double().softmax(1)
    confidence, pred = scores.max(1)
    rows = []
    for threshold in [0., .70, .90, .99]:
        auto = confidence >= threshold
        rows.append([int((~auto).sum()), int((auto & (pred != labels)).sum())])
    return dict(totals=rows, example=[int(pred[0]), round(float(confidence[0])*100, 4)])


def run(archive):
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    (x,y),(test,labels)=load_data(archive)
    x = patch(x[:12000])
    test = place(patch(test), torch.zeros(len(test),dtype=torch.long))
    base = network().eval()
    old = json.loads((OUT/'shift.json').read_text())
    params = np.frombuffer(base64.b64decode(old['weights']), dtype='<f4').copy()
    torch.nn.utils.vector_to_parameters(torch.from_numpy(params),base.parameters())
    # Same examples, order, initialization and number of updates as the centered model.
    ids = torch.randperm(len(x),generator=torch.Generator().manual_seed(28))[:6000]
    x[ids] = faded(x[ids])
    mixed = train(x,y[:len(x)],False)
    metrics = [[stats(net, images, labels) for images in [test,faded(test)]] for net in [base,mixed]]
    assert 10000-metrics[0][0]['totals'][0][1] == old['correct']['0']
    print(metrics)
    example = test[0,0,4:24,4:24]
    assert base64.b64decode(old['samples'][0]['data']) == (example*255).round().byte().numpy().tobytes()
    sample = dict(label=int(labels[0]), index=0, data=old['samples'][0]['data'],
                  faded=base64.b64encode((faded(example)*255).round().byte().numpy().tobytes()).decode())
    result = dict(metrics=metrics, cuts=[0,70,90,99], sample=sample)
    (OUT/'bias.json').write_text(json.dumps(result,separators=(',',':'))+'\n')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('archive',type=Path)
    run(parser.parse_args().archive)
