"""Run with the same CPU environment and local Qwen2.5-0.5B base checkpoint as language.py."""
import json
from language import model, tok, media, torch

torch.set_num_threads(2)
words = ['猫', '狗', '鸟', '鱼', '门', '窗', '杯', '茶', '花', '它']
pairs = [
    ['门前开了花', '买东西要花'],
    ['这只猫趴在窗台上，它', '这只狗趴在窗台上，它']
]
ids = [tok.encode(w) for w in words]
assert all(len(row) == 1 for row in ids)
with torch.inference_mode():
    vectors = model.get_input_embeddings()(torch.tensor(ids).flatten()).float()
    assert vectors.shape == (len(words), 896)
    rows = []
    for pair in pairs:
        prompts = [tok.encode(s) for s in pair]
        assert prompts[0][-1] == prompts[1][-1]
        assert len(prompts[0]) == len(prompts[1])
        if pair == pairs[1]:
            assert sum(a != b for a, b in zip(*prompts)) == 1
        out = model(torch.tensor(prompts), output_hidden_states=True, use_cache=False)
        values = torch.stack(out.hidden_states)[:, :, -1, :].float()
        assert values.shape == (25, 2, 896)
        assert torch.equal(values[0, 0], values[0, 1])
        # Model returns the last layer after its final RMS normalization.
        scores = torch.nn.functional.cosine_similarity(values[:, 0], values[:, 1])
        rows.append({'text': pair, 'pieces': [[tok.decode(i) for i in seq] for seq in prompts],
                     'similarity': [round(x, 6) for x in scores.tolist()],
                     'samples': values[:, :, :32].tolist()})
    data = {'words': words, 'ids': [i[0] for i in ids], 'vectors': vectors.tolist(), 'contexts': rows}
    (media / 'embedding.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
