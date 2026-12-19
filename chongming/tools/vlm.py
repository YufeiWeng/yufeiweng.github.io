"""Reproduce the optional VLM lesson with local Qwen/Qwen3-VL-2B-Instruct, revision
89644892e4d85e24eaac8bacfd4f463576704203. CPU torch 2.6, transformers 4.57.6.
Run python tools/vlm.py /path/to/model. Raw decoded answers, no sampling.
"""
import json
import sys
from pathlib import Path

import torch
from PIL import Image
from transformers import AutoProcessor, Qwen3VLForConditionalGeneration

MEDIA = Path(__file__).resolve().parents[1] / 'media'
PATH = sys.argv[1]
torch.set_num_threads(4)
p = AutoProcessor.from_pretrained(PATH, local_files_only=True)
p.image_processor.size = {'shortest_edge': 65536, 'longest_edge': 221184}
img = Image.open(MEDIA / 'courtyard.webp').convert('RGB')
model = Qwen3VLForConditionalGeneration.from_pretrained(
    PATH, local_files_only=True, dtype=torch.bfloat16, attn_implementation='sdpa'
).eval()


@torch.inference_mode()
def predict(image, q, *, max_new_tokens=90):
    msg = [{'role': 'user', 'content': [{'type': 'image'}, {'type': 'text', 'text': q}]}]
    text = p.apply_chat_template(msg, tokenize=False, add_generation_prompt=True)
    inputs = p(text=[text], images=[image], return_tensors='pt')
    out = model.generate(**inputs, max_new_tokens=max_new_tokens, do_sample=False, top_k=None,
                         top_p=None, temperature=None, return_dict_in_generate=True,
                         output_logits=True)
    ids = out.sequences[0, inputs.input_ids.shape[1]:].tolist()
    assert ids[-1] in (151645, 151643)
    answer = p.tokenizer.decode(ids, skip_special_tokens=True, clean_up_tokenization_spaces=False)
    return inputs, ids, out.logits, answer


if __name__ == '__main__':
    file = MEDIA / 'vlm.json'
    data = json.loads(file.read_text())
    data['parameters'] = model.num_parameters()
    for sample in data['answers']:
        inputs, _, _, sample['a'] = predict(img, sample['q'])
        assert inputs.image_grid_thw[0].tolist() == data['grid']
    file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
