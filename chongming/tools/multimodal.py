"""Same checkpoint and CLI argument as vlm.py. Run with python -B."""
import json
import torch
from vlm import MEDIA, p, model, img, predict

source = json.loads((MEDIA / 'vlm.json').read_text())
questions = source['answers']
config = model.config
vision = config.vision_config
language = config.text_config
data = {'patch': vision.patch_size, 'merge': vision.spatial_merge_size,
        'depth': language.num_hidden_layers, 'dim': language.hidden_size,
        'aux': vision.deepstack_visual_indexes, 'runs': []}
for idx, rect in [(0, None), (0, (0, 0, 1080, 1024)), (0, (0, 135, 496, 916)),
                  (1, None), (3, None)]:
    q = questions[idx]['q']
    inputs, ids, logits, answer = predict(img.crop(rect) if rect else img, q)
    print(idx, rect, inputs.image_grid_thw[0].tolist(), answer, flush=True)
    if rect is None:
        assert answer == questions[idx]['a']
    ids_in = inputs.input_ids[0].tolist()
    text_ids = p.tokenizer.encode(q, add_special_tokens=False)
    start = ids_in.index(config.vision_end_token_id)+1
    assert ids_in[start:start+len(text_ids)] == text_ids
    tokens = [p.tokenizer.decode([v]) for v in text_ids]
    assert ''.join(tokens) == q
    vis_len = ids_in.count(config.image_token_id)
    steps = []
    for tid, scores in zip(ids, logits):
        assert tid == int(scores[0].argmax())
        prob = float(scores[0].float().softmax(0)[tid])
        steps.append([p.tokenizer.decode([tid]), round(prob * 100, 4)])
    assert steps[-1][0] == '<|im_end|>'
    assert ''.join(s[0] for s in steps[:-1]) == answer
    data['runs'].append({'rect': rect, 'q': q, 'a': answer, 'tokens': tokens, 'length': len(ids_in),
                         'image': vis_len, 'grid': inputs.image_grid_thw[0, 1:].tolist(), 'steps': steps})
    if len(data['runs']) == 1:
        with torch.inference_mode():
            features, earlier = model.model.get_image_features(inputs.pixel_values, inputs.image_grid_thw)
            assert features[0].shape == (vis_len, language.hidden_size)
            assert len(earlier) == 3 and all(v.shape == features[0].shape for v in earlier)
            data['samples'] = features[0][:, :8].float().tolist()
    (MEDIA / 'multimodal.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
