"""CPU torch 2.6 / transformers 4.57.6, Qwen/Qwen2.5-0.5B (base),
revision 060db6499f32faf8b98477b0a26969ef7d8b9987. Pass a local model directory.
"""
import json
from pathlib import Path
import sys

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

torch.set_num_threads(4)
folder = Path(sys.argv[1])
media = Path(__file__).resolve().parents[1] / 'media'
tok = AutoTokenizer.from_pretrained(folder, local_files_only=True)
model = AutoModelForCausalLM.from_pretrained(
    folder, dtype=torch.bfloat16, attn_implementation='eager', local_files_only=True
).eval()


@torch.inference_mode()
def predict(ids, k=1):
    probs = model(torch.tensor([ids])).logits[0, -1].float().softmax(-1)
    vals, indices = probs.topk(k)
    return [[i, tok.decode(i), round(100 * v, 4)] for v, i in zip(vals.tolist(), indices.tolist())]


def branch(start, n):
    ids = tok.encode(start)
    first = predict(ids, 3)
    idx, text, pct = next(item for item in first if item[1] == n[0])
    path = [[idx, text, pct]]
    for _ in range(n[1] - 1):
        ids.append(path[-1][0])
        path.extend(predict(ids))
    return path


def save(name, obj):
    (media / (name + '.json')).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    examples = ['小猫喜欢吃', '小兔子喜欢吃', '照片里有三只猫。左边的猫是']
    pieces = ['小猫喜欢吃鱼', '小兔子喜欢吃胡萝卜', '照片里有三只猫。']
    start = '小猫趴在'
    save('language', {
        'prompts': [{'text': s, 'top': predict(tok.encode(s), 5)} for s in examples],
        'pieces': [[[i, tok.decode(i)] for i in tok.encode(s)] for s in pieces],
        'start': start,
        'branches': [branch(start, n) for n in [('桌子上', 10), ('窗', 7)]]
    })
