"""OFA-Sys/chinese-clip-vit-base-patch16 at 36e679e65c2a2fead755ae21162091293ad37834.
Pass a local checkpoint directory. Torch 2.6 CPU, Pillow 11.3, transformers 4.57.6.
"""
from pathlib import Path
import json
import sys
import torch
from PIL import Image
from transformers import ChineseCLIPModel, ChineseCLIPProcessor

torch.set_num_threads(4)
folder = Path(sys.argv[1])
media = Path(__file__).resolve().parents[1] / 'media'
model = ChineseCLIPModel.from_pretrained(folder, local_files_only=True).eval()
processor = ChineseCLIPProcessor.from_pretrained(folder, local_files_only=True, use_fast=False)
images = ['cat-reference.png', 'shirt-horizontal.png', 'courtyard.webp', 'shirt-vertical.png']
labels = ['一只猫的脸部特写', '一件蓝白条纹短袖上衣', '院子里有三只猫', '一只小狗的脸部特写',
          '一只老虎', '蓝白横条纹的T恤', '蓝白竖条纹的T恤']
pixels = [Image.open(media / f).convert('RGB') for f in images]
batch = processor(images=pixels, text=labels, padding=True, return_tensors='pt')
with torch.inference_mode():
    output = model(**batch)
    visual, text = output.image_embeds, output.text_embeds
    scale = model.logit_scale.exp()
    assert visual.shape == (4, 512) and text.shape == (7, 512)
    assert torch.allclose((visual @ text.T)*scale, output.logits_per_image, atol=1e-4)
    assert torch.allclose(visual.norm(dim=-1), torch.ones(4))
    assert torch.allclose(text.norm(dim=-1), torch.ones(7))
    # Preserve vectors so the page can compute all pair scores and rankings offline.
    data = {'images': [Path(f).stem for f in images], 'labels': labels,
            'visual': visual.tolist(), 'text': text.tolist(), 'scale': scale.item()}
    print(visual @ text.T)
    (media / 'clip.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
