"""Fixed educational comparisons on the small, local MNIST classifier from chapter 19."""
import argparse
from pathlib import Path
from base64 import b64encode, b64decode
import json
import numpy as np
import torch
from mnist import load_data, network
from shift import patch, place

OUT = Path(__file__).resolve().parents[1]/'media'
MAX = 16


def encode(arr):
    return b64encode(arr.astype('u1').tobytes()).decode('ascii')


def example(net, x, label, idx):
    x = x.clone().requires_grad_()
    loss = torch.nn.functional.cross_entropy(net(x), label)
    grad = torch.autograd.grad(loss, x)[0]
    base = (x.detach().numpy()*255).round().astype(int).flatten()
    diff = (base + MAX*grad.sign().numpy().astype(int).flatten()).clip(0,255)-base
    # Permute exactly the same signed changes. Keep saturation constraints intact.
    bucket = np.where((base>=MAX)&(base<=255-MAX), -1, base)
    rng = np.random.default_rng(27+idx)
    shuffled = diff.copy()
    for v in np.unique(bucket):
        mask = bucket==v
        shuffled[mask] = rng.permutation(diff[mask])
    assert np.array_equal(np.sort(diff), np.sort(shuffled))
    runs = []
    for direction in [diff,shuffled]:
        images = np.stack([base+direction*i/MAX for i in range(MAX+1)])
        assert images.min()>=0 and images.max()<=255
        scores = net(torch.tensor(images,dtype=torch.float32).reshape(-1,1,28,28)/255)
        prob = scores.double().softmax(1)
        top = prob.argmax(1).tolist()
        runs.append(dict(changes=encode(direction+MAX), top=top, scores=[round(v*100,4) for v in prob[:,label.item()].tolist()]))
    print(idx,label.item(),runs[0]['top'], runs[1]['top'],runs[0]['scores'][-1])
    return dict(index=idx,label=label.item(),pixels=encode(base),runs=runs)


def make(path):
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
    _,(x,y)=load_data(path)
    params=np.frombuffer(b64decode(json.loads((OUT/'shift.json').read_text())['weights']),dtype='<f4')
    net=network().eval()
    torch.nn.utils.vector_to_parameters(torch.from_numpy(params.copy()),net.parameters())
    records=[]
    for i in [111,1,200,536]:
        img=place(patch(x[i:i+1]),torch.zeros(1,dtype=torch.long))
        records.append(example(net,img,y[i:i+1],i))
    return dict(maximum=MAX, samples=records)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('archive',type=Path)
    data=make(parser.parse_args().archive)
    (OUT/'adversarial.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
