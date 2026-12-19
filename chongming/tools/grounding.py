"""Rebuild visual grounding with python -B tools/grounding.py /local/qwen /local/dino.

Use the CPU stack and Qwen3-VL-2B-Instruct revision in vlm.py.
IDEA-Research/grounding-dino-tiny @ a2bb814dd30d776dcf7e30523b00659f4f141c71.
The two models independently receive the unmarked courtyard. No network.
"""
import hashlib
import json
import sys
from pathlib import Path

MEDIA = Path(__file__).resolve().parents[1] / 'media'
PHOTO = MEDIA / 'courtyard.webp'
FILE = MEDIA / 'grounding.json'


def cat_boxes():
    """Same 25/100 threshold and greedy IoU > 0.5 suppression as ch. 6."""
    def area(b):
        return (b[2] - b[0]) * (b[3] - b[1])

    def overlap(a, b):
        w, h = [max(0, min(a[i+2], b[i+2]) - max(a[i], b[i])) for i in (0, 1)]
        return w*h / (area(a) + area(b) - w*h)

    detections = json.loads((MEDIA / 'detection.json').read_text())
    kept = []
    for row in detections['candidates']:
        if row['score'] >= 0.25 and all(overlap(b, row['box']) <= 0.5 for b in kept):
            kept.append(row['box'])
    return kept


def dino_runs(path, rows, threshold):
    import torch
    from PIL import Image
    from transformers import AutoModelForZeroShotObjectDetection, AutoProcessor

    torch.set_num_threads(2)
    processor = AutoProcessor.from_pretrained(path, local_files_only=True, use_fast=False)
    model = AutoModelForZeroShotObjectDetection.from_pretrained(path, local_files_only=True).eval()
    image = Image.open(PHOTO).convert('RGB')
    for row in rows.values():
        with torch.inference_mode():
            inputs = processor(images=image, text=row['q'], return_tensors='pt')
            assert list(inputs.pixel_values.shape[-2:]) == [800, 1200]
            out = model(**inputs)
            # One text query at a time. Keep every box above the box threshold.
            scores = out.logits[0].sigmoid().max(dim=-1).values
            assert len(scores) == 900
            center, size = out.pred_boxes[0].chunk(2, -1)
            corners = torch.cat((center - size/2, center + size/2), dim=-1)
            boxes = corners * corners.new_tensor(image.size * 2)
            row['hits'] = [
                {'score': round(scores[i].item(), 7), 'box': [round(x, 3) for x in boxes[i].tolist()]}
                for i in scores.argsort(descending=True) if scores[i] > threshold
            ]
            print(row['q'], row['hits'], flush=True)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    data = json.loads(FILE.read_text())
    assert hashlib.sha256(PHOTO.read_bytes()).hexdigest() == data['imageSha256']
    data['yolo'] = cat_boxes()
    dino_runs(sys.argv[2], data['dino'], data['cut'])
    # vlm.py loads the local checkpoint from argv[1] and sets the thread count.
    from vlm import img, predict
    for key, row in data['qwen'].items():
        # The three-cat reply includes JSON labels and takes 105 tokens.
        inputs, _, _, row['a'] = predict(img, row['q'], max_new_tokens=192 if key == 'cats' else 90)
        assert inputs.image_grid_thw[0].tolist() == [1, 24, 36]
        print(row['q'], row['a'], flush=True)
    FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
