"""Record Qwen2.5-0.5B base attention, same environment and argument as language.py."""
import json
import torch
from language import media, model, tok

sentence = '小猫趴在窗台上，它在晒太阳。'
ids = tok.encode(sentence)
tokens = [tok.decode(i) for i in ids]
j = tokens.index('它')
with torch.inference_mode():
    out = model(torch.tensor([ids]), output_attentions=True, use_cache=False)
    att = torch.stack(out.attentions)[:, 0].float()
    assert list(att.shape) == [24, 14, len(ids), len(ids)]
    assert not torch.triu(att, diagonal=1).any()
    assert (att.sum(-1) - 1).abs().max() < 0.005
    # Check that the example row is unchanged when future tokens are removed.
    short = model(torch.tensor([ids[:j+1]]), output_attentions=True, use_cache=False)
    assert all(torch.equal(a[:, :, j, :j+1], b[:, :, j]) for a, b in zip(out.attentions, short.attentions))
    values, choices = short.logits[0, -1].float().softmax(-1).topk(4)
    top = [[tok.decode(i), round(100*v, 4)] for v, i in zip(values.tolist(), choices.tolist())]
    print(tokens, top)
    # Retain the entire lower triangle per head, in percent.
    rows = [[[[round(v*100, 6) for v in row[:r+1]] for r, row in enumerate(head)]
             for head in layer] for layer in att.tolist()]
    data = {'tokens': tokens, 'rows': rows, 'top': top}
    (media / 'attention.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
