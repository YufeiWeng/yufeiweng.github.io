"""Export numeric masks for the fixed courtyard example, using TorchVision 0.21.0 CPU.

Run python tools/segmentation.py /path/to/maskrcnn_resnet50_fpn_v2_coco-73cbd019.pth
Weights: https://download.pytorch.org/models/maskrcnn_resnet50_fpn_v2_coco-73cbd019.pth
"""
import base64
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
import torch
from torchvision.models.detection import maskrcnn_resnet50_fpn_v2
from torchvision.transforms.functional import to_tensor

MEDIA = Path(__file__).resolve().parents[1] / 'media'
WEIGHTS = '73cbd0190fcbe3ba339921fbce2c3a0b6bb9126c9a133c85e43a2a8e060a109e'
PHOTO = '6f831131d09fa901e1c60037630f208840b3cb2d11b637b1e147249c63617924'
CAT = 17  # COCO category id, as used by TorchVision


def scores(values):
    return np.floor(values.astype(np.float64) * 100).astype(np.uint8)


def compact(values):
    """Store (length, value) byte pairs within the nonzero bounding rectangle."""
    y, x = np.nonzero(values)
    left, top = int(x.min()), int(y.min())
    rect = values[top:y.max()+1, left:x.max()+1]
    flat = rect.ravel()
    stops = np.r_[np.flatnonzero(flat[1:] != flat[:-1])+1, len(flat)]
    start = 0
    runs = bytearray()
    for end in stops:
        while start < end:
            count = min(255, int(end)-start)
            runs.extend((count, flat[start]))
            start += count
    return dict(rect=[left, top, rect.shape[1], rect.shape[0]],
                runs=base64.b64encode(runs).decode('ascii'))


@torch.inference_mode()
def export(path):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == WEIGHTS
    photo = MEDIA / 'courtyard.webp'
    assert hashlib.sha256(photo.read_bytes()).hexdigest() == PHOTO
    torch.set_num_threads(4)
    model = maskrcnn_resnet50_fpn_v2(weights=None, weights_backbone=None)
    model.load_state_dict(torch.load(path, map_location='cpu', weights_only=True))
    model.eval()
    # Capture the network output before TorchVision projects it onto the original image.
    logits = []
    handle = model.roi_heads.mask_predictor.register_forward_hook(
        lambda module, inputs, output: logits.append(output))
    prediction = model([to_tensor(Image.open(photo).convert('RGB'))])[0]
    handle.remove()
    selected = torch.where((prediction['labels'] == CAT) & (prediction['scores'] >= .5))[0].tolist()
    selected.sort(key=lambda i: prediction['boxes'][i, 0].item())
    assert len(selected) == 3
    result = []
    for i in selected:
        values = scores(prediction['masks'][i, 0].numpy())
        assert values.shape == (1024, 1536)
        print(i, int((values >= 50).sum()), 'pixels at 50')
        result.append(dict(box=prediction['boxes'][i].tolist(), **compact(values)))
    heat = scores(logits[0][selected[0], CAT].sigmoid().numpy())
    assert heat.shape == (28, 28)
    payload = dict(cats=result, heat=heat.ravel().tolist())
    (MEDIA / 'segmentation.json').write_text(json.dumps(payload, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    export(Path(sys.argv[1]))
