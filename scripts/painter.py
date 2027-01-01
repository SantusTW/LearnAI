"""
Trains the small picture AI of chapter 4. Started by scripts/painter.ts, which also draws the pictures.
It learns to take noise out of a picture. In the game, src/ai/painter.ts does the same sums.
"""
import json, math, os, sys, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F

work, out, steps = sys.argv[1], sys.argv[2], int(sys.argv[3])
dev = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(5)
A, B, C, E = 32, 48, 64, 64


class Painter(nn.Module):
    def __init__(self):
        super().__init__()
        # What is in the picture, what somebody holds, day or night, and the time on a clock. The last one of each: not said.
        self.words = nn.ModuleList([nn.Embedding(n + 1, E) for n in (9, 4, 2, 13)])
        self.t1, self.t2 = nn.Linear(E, E), nn.Linear(E, E)
        conv = lambda a, b, s=1: nn.Conv2d(a, b, 3, s, 1)
        self.convs = nn.ModuleList([conv(3, A), conv(A, A), conv(A, B, 2), conv(B, B), conv(B, C, 2), conv(C, C), conv(C, C), conv(C, C), conv(C + B, B), conv(B, B), conv(B + A, A), conv(A, A), conv(A, 3)])
        # Every layer hears what is wanted: a factor and a shift for each channel.
        self.hear = nn.ModuleList([nn.Linear(E, c.out_channels * 2) for c in self.convs[:-1]])

    def forward(self, x, t, words):
        f = torch.exp(torch.arange(E // 2, device=x.device) * (-math.log(1000) / (E // 2 - 1)))
        a = t[:, None] * 1000 * f[None]
        h = self.t2(F.silu(self.t1(torch.cat([a.sin(), a.cos()], 1))))
        e = F.silu(h + sum(w(words[:, i]) for i, w in enumerate(self.words)))

        def layer(i, x):
            k, b = self.hear[i](e)[:, :, None, None].chunk(2, 1)
            return F.silu(self.convs[i](x) * (1 + k) + b)

        up = lambda x: F.interpolate(x, scale_factor=2, mode="nearest")
        a = layer(1, layer(0, x))
        b = layer(3, layer(2, a))
        c = layer(4, b)
        for i in (5, 6, 7):
            c = c + layer(i, c)
        b = layer(9, layer(8, torch.cat([up(c), b], 1)))
        a = layer(11, layer(10, torch.cat([up(b), a], 1)))
        return self.convs[12](a)


def load(name):
    p = np.fromfile(os.path.join(work, name + ".pictures"), np.uint8).reshape(-1, 32, 32, 3)
    w = np.fromfile(os.path.join(work, name + ".words"), np.uint8).reshape(-1, 4)
    return torch.from_numpy(p).to(dev), torch.from_numpy(w.astype(np.int64)).to(dev)


NOT_SAID = torch.tensor([9, 4, 2, 13], device=dev)
# How much of the picture, and how much noise, at time t from 0 (clean) to 1 (only noise).
mix = lambda t: (torch.cos(t * math.pi / 2), torch.sin(t * math.pi / 2))


def train(net, pile, steps, rate):
    pictures, words = load(pile)
    slow = Painter().to(dev)
    slow.load_state_dict(net.state_dict())
    opt = torch.optim.AdamW(net.parameters(), lr=rate, weight_decay=1e-4)
    size, start = 256, time.time()
    for s in range(steps):
        for g in opt.param_groups:
            g["lr"] = rate * min(1, (s + 1) / 300) * (0.5 + 0.5 * math.cos(math.pi * s / steps) * 0.98 + 0.01)
        i = torch.randint(0, len(pictures), (size,), device=dev)
        x = pictures[i].permute(0, 3, 1, 2).float() / 127.5 - 1
        w = words[i].clone()
        # Now and then it gets no words at all, so that it can tell later what the words change. And often
        # one of them is missing, so that it learns what each word means on its own.
        w = torch.where(torch.rand(size, 1, device=dev) < 0.1, NOT_SAID, w)
        w = torch.where(torch.rand(size, 4, device=dev) < 0.12, NOT_SAID, w)
        t = torch.rand(size, device=dev)
        a, b = (v[:, None, None, None] for v in mix(t))
        n = torch.randn_like(x)
        loss = F.mse_loss(net(x * a + n * b, t, w), n * a - x * b)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        nn.utils.clip_grad_norm_(net.parameters(), 1.0)
        opt.step()
        with torch.no_grad():
            k = min(0.999, (s + 1) / (s + 10))
            for p, q in zip(slow.parameters(), net.parameters()):
                p.lerp_(q, 1 - k)
        if s % 2000 == 0 or s == steps - 1:
            print(f"{pile} {s} of {steps}: {loss.item():.4f}, {time.time() - start:.0f} s", flush=True)
    return slow


@torch.no_grad()
def paint(net, words, steps=24, strong=1.0, seed=1):
    g = torch.Generator().manual_seed(seed)
    w = torch.tensor(words, device=dev)
    x = torch.randn((len(w), 3, 32, 32), generator=g).to(dev)
    for s in range(steps):
        t0, t1 = 1 - s / steps, 1 - (s + 1) / steps
        t = torch.full((len(w),), t0, device=dev)
        v = net(x, t, w)
        if strong != 1:
            v0 = net(x, t, NOT_SAID.expand(len(w), 4))
            v = v0 + (v - v0) * strong
        (a, b), (c, d) = mix(torch.tensor(t0)), mix(torch.tensor(t1))
        clean = (x * a - v * b).clamp(-1, 1)
        x = clean * c + (x - clean * a) / b * d if t1 > 0 else clean
    return ((x.permute(0, 2, 3, 1).cpu().numpy() + 1) * 127.5).clip(0, 255).astype(np.uint8)


def keep(net, name):
    """Every table of numbers as small whole numbers, with its size and its largest value in front."""
    head, body = [], b""
    for n, p in net.state_dict().items():
        x = p.float().cpu().numpy()
        # Every channel has its own scale.
        rows = x.reshape(len(x), -1)
        most = np.abs(rows).max(1) + 1e-9
        head.append({"name": n, "shape": list(x.shape), "scale": [float(f"{m / 127:.5g}") for m in most]})
        body += np.round(rows / (most / 127)[:, None]).astype(np.int8).tobytes()
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    with open(os.path.join(out, name), "wb") as f:
        f.write(len(h).to_bytes(4, "little") + h + body)
    print(name, 4 + len(h) + len(body), "bytes")


if __name__ == "__main__":
    net = Painter().to(dev)
    print(sum(p.numel() for p in net.parameters()), "knobs")
    if len(sys.argv) > 4:
        # The first round is there already.
        first = Painter().to(dev)
        first.load_state_dict(torch.load(os.path.join(work, "first.pt"), map_location=dev))
    else:
        first = train(net, "adverts", steps, 1.5e-3)
        torch.save(first.state_dict(), os.path.join(work, "first.pt"))
        keep(first, "painter-1.bin")
    net.load_state_dict(first.state_dict())
    second = train(net, "clocks", steps // 3, 1e-3)
    torch.save(second.state_dict(), os.path.join(work, "second.pt"))
    keep(second, "painter-2.bin")
    rows = [[0, 0, 0, 13]] * 4 + [[0, 0, 1, 13]] * 4 + [[1, 0, 0, 13]] * 4 + [[2, 0, 1, 13]] * 4 + [[3, 1, 1, 13]] * 8 + [[3, 1, 0, 13]] * 4 + [[4, 1, 1, 13]] * 4 + [[5, 0, 0, 13]] * 8 + [[5, 0, 0, 6]] * 8 + [[5, 0, 0, 3]] * 8 + [[6, 0, 0, 13]] * 12
    for strong in (1.0, 2.0):
        np.concatenate([paint(first, rows, strong=strong), paint(second, rows, strong=strong)]).tofile(os.path.join(work, f"test-{strong}.bin"))
