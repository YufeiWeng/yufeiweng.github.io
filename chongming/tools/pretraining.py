"""Tiny causal language model, CPU PyTorch 2.6.0. Run python tools/pretraining.py."""
import json
from pathlib import Path
import torch
from torch import nn

torch.set_num_threads(1)
torch.use_deterministic_algorithms(True)
vocab = ['小橘', '小白', '今天', '吃了', '鱼', '虾', '。']
mask = torch.triu(torch.ones(4, 4, dtype=torch.bool), 1)


class Diary(nn.Module):
    def __init__(self):
        super().__init__()
        self.embed = nn.Embedding(len(vocab), 16)
        self.pos = nn.Embedding(4, 16)
        self.block = nn.TransformerEncoderLayer(
            d_model=16, nhead=2, dim_feedforward=32, dropout=0, batch_first=True)
        self.head = nn.Linear(16, len(vocab))

    def forward(self, x):
        n = x.shape[1]
        h = self.embed(x) + self.pos(torch.arange(n))
        return self.head(self.block(h, src_mask=mask[:n, :n]))


def train(count):
    torch.manual_seed(42)
    model = Diary()
    rows = [[name, 2, 3, 4 if i < fish else 5, 6]
            for name, fish in enumerate([count, 10-count]) for i in range(10)]
    seq = torch.tensor(rows)
    prompt = torch.tensor([[0, 2, 3], [1, 2, 3]])
    optimizer = torch.optim.AdamW(model.parameters(), lr=.015)
    trace = []
    for step in range(81):
        optimizer.zero_grad(set_to_none=True)
        logits = model(seq[:, :-1])
        loss = nn.functional.cross_entropy(logits.flatten(0, 1), seq[:, 1:].flatten())
        with torch.no_grad():
            prob = model(prompt)[:, -1].softmax(-1)
            # A future food word must not affect its own prediction.
            assert torch.allclose(prob.repeat_interleave(10, 0), logits[:, 2].softmax(-1), atol=1e-5)
            trace.append([[round(x, 8) for x in a] for a in prob.tolist()])
        if step < 80:
            loss.backward()
            optimizer.step()
    return {'count': count, 'rows': rows, 'trace': trace}


runs = [train(k) for k in [8, 5, 2]]
assert all(row['trace'][0] == runs[0]['trace'][0] for row in runs)
for run in runs:
    for i, f in enumerate([run['count'], 10-run['count']]):
        assert abs(run['trace'][-1][i][4]-f/10) < .035
out = Path(__file__).resolve().parents[1] / 'media' / 'pretraining.json'
out.write_text(json.dumps({'vocab': vocab, 'runs': runs}, ensure_ascii=False, separators=(',', ':'))+'\n')
