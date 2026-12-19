"""Same Qwen3-VL checkpoint and settings as vlm.py. Pass its local directory."""
import json
from vlm import predict, img, p, model, torch, MEDIA

q = '照片里有三只猫。左边的猫是什么颜色？请用一句话回答。'
with torch.inference_mode():
    msg = [{'role': 'user', 'content': [{'type': 'text', 'text': q}]}]
    text = p.apply_chat_template(msg, tokenize=False, add_generation_prompt=True)
    inputs = p(text=[text], return_tensors='pt')
    assert 'pixel_values' not in inputs
    out = model.generate(**inputs, max_new_tokens=90, do_sample=False, top_k=None,
                         top_p=None, temperature=None, return_dict_in_generate=True, output_logits=True)
    ids = out.sequences[0, inputs.input_ids.shape[1]:].tolist()
    assert ids[-1] in (151645, 151643)
    plain = p.tokenizer.decode(ids, skip_special_tokens=True, clean_up_tokenization_spaces=False)
    inputs, visual_ids, _, with_image = predict(img, q)
    result = dict(question=q, plain=plain, with_image=with_image, text_ids=ids, photo_ids=visual_ids,
                  grid=inputs.image_grid_thw[0].tolist())
    print(result)
    (MEDIA / 'bridge.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
