"""Reproduce the doctor's CT demo offline. No weights or original files on the site.

Run with the official MONAI lung_nodule_ct_detection 0.6.11 model.pt and
the reviewed 80 x 320 x 400 de-identified HU block (.npy, little-endian int16).
This block extends the public lesson's 23 slices by 29 before and 28 after,
using the same field of view. The input hash prevents use with other data.
Torch 2.6.0+cpu, torchvision 0.21.0+cpu, MONAI 1.4.0, numpy 1.26.4, nibabel 5.3.2.
"""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import torch
from monai.apps.detection.networks.retinanet_detector import RetinaNetDetector
from monai.apps.detection.networks.retinanet_network import RetinaNet, resnet_fpn_feature_extractor
from monai.apps.detection.utils.anchor_utils import AnchorGeneratorWithAnchorShape
from monai.data import MetaTensor
from monai.data.box_utils import clip_boxes_to_image
from monai.networks.nets import resnet50
from monai.transforms import Orientation, ScaleIntensityRange, Spacing

ROOT = Path(__file__).resolve().parents[1] / 'media'
MODEL = 'b5e79231466adae93a6fe8e8594029e9add142914e223b879aa0343bb2402d01'
BLOCK = '961a06875b58d46e4b394f34bfe14ae0aa26c54678e4116195d8c8cb672925f9'


def infer(weights, raw):
    # Bundle inference.json, one subvolume (no tiling), FP32. Only HU go in.
    backbone = resnet50(spatial_dims=3, n_input_channels=1, conv1_t_stride=[2, 2, 1],
                        conv1_t_size=[7, 7, 7])
    net = RetinaNet(spatial_dims=3, num_classes=1, num_anchors=3, size_divisible=(16, 16, 8),
                    feature_extractor=resnet_fpn_feature_extractor(backbone, 3, False, [1, 2], None))
    anchors = AnchorGeneratorWithAnchorShape(feature_map_scales=[1, 2, 4],
                                             base_anchor_shapes=[[6, 8, 4], [8, 6, 5], [10, 10, 6]])
    detector = RetinaNetDetector(network=net, anchor_generator=anchors, spatial_dims=3,
                                num_classes=1, size_divisible=(16, 16, 8))
    detector.set_target_keys(box_key='box', label_key='label')
    detector.set_box_selector_parameters(score_thresh=.02, topk_candidates_per_level=1000,
                                         nms_thresh=.22, detections_per_img=300)
    net.load_state_dict(torch.load(weights, map_location='cpu', weights_only=True), strict=True)
    detector.eval()
    affine = np.diag([-.78125, -.78125, 1., 1.])
    image = MetaTensor(torch.from_numpy(raw.T.copy()).float()[None], affine=affine)
    image = Orientation(axcodes='RAS')(image)
    image = Spacing(pixdim=(.703125, .703125, 1.25))(image)
    image = ScaleIntensityRange(-1024., 300., 0., 1., clip=True)(image)
    transform = np.linalg.solve(affine, image.affine.numpy())

    def original(box):
        points = box.detach().numpy().reshape(2, 3) @ transform[:3, :3].T + transform[:3, 3]
        return np.sort(points, axis=0).round(5).ravel().tolist()

    trace = {'candidates': []}
    selector = detector.box_selector
    select = selector.select_boxes_per_image

    def inspect(boxes, logits, size):
        # Observe the official selector without changing its result.
        kept = select(boxes, logits, size)
        offset = 0
        for level, (pred, scores) in enumerate(zip(boxes, logits)):
            ids, values, _ = selector.select_top_score_idx_per_level(scores)
            clipped, valid = clip_boxes_to_image(pred[ids], size, remove_empty=True)
            for i, s, box in zip(ids[valid], values[valid], clipped):
                trace['candidates'].append(dict(level=level, score=float(s),
                    anchor=original(detector.anchors[0][offset + i]), box=original(box)))
            offset += len(pred)
        return kept

    def grids(module, inputs, output):
        trace['grids'] = [list(grid.shape[2:]) for grid in output[detector.cls_key]]

    net.register_forward_hook(grids)
    selector.select_boxes_per_image = inspect
    with torch.inference_mode():
        result = detector([image.as_tensor()])[0]
    trace['candidates'].sort(key=lambda r: -r['score'])
    trace['kept'] = [next(i for i, item in enumerate(trace['candidates'])
                          if item['box'] == original(box) and item['score'] == float(score))
                     for box, score in zip(result['box'], result[detector.pred_score_key])]
    return trace


def export(trace, raw, dest):
    if len(trace['candidates']) != 38 or len(trace['kept']) != 3:
        raise ValueError('Unexpected detection trace. Review before exporting.')
    # Only add the reference point after detection, in reindexed crop coordinates.
    trace['reference'] = [143.75777339, 123.49762573, 40.44082230]
    trace['views'] = []
    data = bytearray()
    for i in trace['kept']:
        center = np.array(trace['candidates'][i]['box']).reshape(2, 3).mean(axis=0)
        x, y, z = np.rint(center).astype(int)
        x0, y0, z0 = x - 40, y - 40, max(0, min(z - 11, 57))
        trace['views'].append([int(n) for n in (x0, y0, z0, z)])
        data.extend(np.clip(np.floor((raw[z].astype(float) + 1350) * 255 / 1499 + .5), 0, 255)
                    .astype(np.uint8).tobytes())
        crop = raw[z0:z0+23, y0:y0+80, x0:x0+80]
        assert crop.shape == (23, 80, 80)
        data.extend(crop.astype('<i2').tobytes())
    (dest / 'ct-doctor.dat').write_bytes(data)
    (dest / 'ct-doctor.json').write_text(json.dumps(trace, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    weights = Path(sys.argv[1])
    volume = np.load(sys.argv[2], allow_pickle=False)
    if (hashlib.sha256(weights.read_bytes()).hexdigest() != MODEL or
            volume.shape != (80, 320, 400) or volume.dtype != np.dtype('<i2') or
            hashlib.sha256(volume.tobytes()).hexdigest() != BLOCK):
        raise ValueError('Unreviewed input or weights.')
    torch.set_num_threads(4)
    export(infer(weights, volume), volume, Path(sys.argv[3]) if len(sys.argv)>3 else ROOT)
