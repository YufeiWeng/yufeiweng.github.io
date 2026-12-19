"""CPU torch 2.6.0, transformers 4.57.6. Pass two local checkpoint paths, base then Instruct.
Qwen2.5-0.5B 060db6499f32faf8b98477b0a26969ef7d8b9987
Qwen2.5-0.5B-Instruct 7ae557604adf67be50417f59c2c2f167def9a775
"""
from pathlib import Path
import gc
import json
import sys

from transformers import AutoTokenizer, AutoModelForCausalLM
import torch

torch.set_num_threads(3)
note = '留言：周五下午三点到东门接小橘。'
instructions = ['请从留言里提取地点，只写地点。', '请从留言里提取猫名，只写猫名。',
                '请从留言里提取电话号码，没有就写「未提及」。']
records = [{'request': text} for text in instructions]
limit = 24
for i, path in enumerate(sys.argv[1:3]):
    tok = AutoTokenizer.from_pretrained(path, local_files_only=True)
    model = AutoModelForCausalLM.from_pretrained(
        path, local_files_only=True, dtype=torch.bfloat16, attn_implementation='eager').eval()
    for rec in records:
        q = note + rec['request']
        formats = {'base' if i == 0 else 'instruct': '用户：'+q+'\n助手：'}
        if i:
            formats['chat'] = tok.apply_chat_template(
                [{'role': 'user', 'content': q}], tokenize=False, add_generation_prompt=True)
        for name, text in formats.items():
            inputs = tok(text, return_tensors='pt')
            ids = inputs.input_ids[0].tolist()
            if name == 'instruct':
                assert ids == rec['base']['input_ids']
            with torch.inference_mode():
                result = model.generate(**inputs, max_new_tokens=limit, do_sample=False,
                                        temperature=None, top_k=None, top_p=None, pad_token_id=tok.eos_token_id)
            answer = result[0, len(ids):].tolist()
            rec[name] = dict(prompt=text, input_ids=ids, ids=answer, stopped=answer[-1] == tok.eos_token_id,
                             text=tok.decode(answer, skip_special_tokens=True, clean_up_tokenization_spaces=False))
            print(name, repr(rec[name]['text']), rec[name]['stopped'], flush=True)
    del model
    gc.collect()
assert all(len(r)==4 and r['chat']['stopped'] for r in records)
file = Path(__file__).resolve().parents[1] / 'media' / 'instruction.json'
file.write_text(json.dumps(dict(note=note, limit=limit, cases=records), ensure_ascii=False, indent=2)+'\n')
