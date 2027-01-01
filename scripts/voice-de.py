"""
Speaks the German sentences with Qwen3-TTS (Apache 2.0) and checks each one with Whisper (MIT).
Runs on your own computer, nothing is sent anywhere. Started by scripts/voice.ts, which also
explains the setup:   python scripts/voice-de.py <work folder> [how many tries]

<work folder>/wanted.json   [{"file", "who", "say", "text", "words"?}]   sentences that still need a recording
                            (a list of single words is spoken in one go and then cut: see "words")
<work folder>/lines/        one wav per sentence
<work folder>/report.json   what Whisper heard, for every sentence
"""
import glob, json, os, re, sys, time

work = os.path.abspath(sys.argv[1])
tries = int(sys.argv[2]) if len(sys.argv) > 2 else 6
here = os.path.dirname(os.path.abspath(__file__))
os.environ["HF_HOME"] = os.path.join(work, "hf")
os.environ["HF_HUB_OFFLINE"] = "1"
import librosa, numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
from qwen_tts.inference.qwen3_tts_model import VoiceClonePromptItem
from transformers import WhisperForConditionalGeneration, WhisperProcessor


def model(name):
    found = glob.glob(os.path.join(work, "hf", "hub", "models--" + name.replace("/", "--"), "snapshots", "*"))
    if not found:
        sys.exit(f"{name} is missing. See the top of scripts/voice.ts.")
    return found[0]


# --- what was said, compared with what should be said ------------------------------
ONES = "null ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn".split()
TENS = "x x zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig".split()


def number(n):
    if 1100 <= n < 2000:
        return number(n // 100) + "hundert" + (number(n % 100) if n % 100 else "")
    if n >= 1000:
        return (number(n // 1000) if n >= 2000 else "") + "tausend" + (number(n % 1000) if n % 1000 else "")
    if n >= 100:
        return (number(n // 100) if n >= 200 else "") + "hundert" + (number(n % 100) if n % 100 else "")
    if n >= 20:
        return (ONES[n % 10] + "und" if n % 10 else "") + TENS[n // 10]
    return "eins" if n == 1 else ONES[n]


def plain(s):
    """Only the sounds count: no capitals, spaces or signs, and numbers as words."""
    s = re.sub(r"(\d)\.(\d{3})\b", r"\1\2", s.lower())
    s = re.sub(r"\d+", lambda m: number(int(m[0])), s)
    return re.sub(r"[^a-zäöü]", "", s.replace("ß", "ss").replace("é", "e"))


def away(a, b):
    """How many letters are different."""
    a, b = plain(a), plain(b)
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (x != y))
    return row[-1]


# --- the two models ----------------------------------------------------------------
tts = Qwen3TTSModel.from_pretrained(model("Qwen/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cuda:0", dtype=torch.bfloat16, attn_implementation="sdpa")
ears_at = model("openai/whisper-large-v3-turbo")
ears_in = WhisperProcessor.from_pretrained(ears_at)
ears = WhisperForConditionalGeneration.from_pretrained(ears_at, dtype=torch.float16).to("cuda:0").eval()

# --- speaking ------------------------------------------------------------------------
reference = open(os.path.join(here, "voices-de", "reference.txt"), encoding="utf8").read().strip()
voices = {}


def voice(who):
    """What the model has to know about a voice. Worked out once, then kept in the work folder."""
    if who not in voices:
        sound = os.path.join(here, "voices-de", who + ".flac")
        kept = os.path.join(work, "voices", who + ".pt")
        if not os.path.exists(kept) or os.path.getmtime(kept) < os.path.getmtime(sound):
            os.makedirs(os.path.dirname(kept), exist_ok=True)
            # On the processor: a graphics card would need minutes for every new length of sound.
            slow = voices.setdefault("", None) or Qwen3TTSModel.from_pretrained(model("Qwen/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cpu", dtype=torch.float32, attn_implementation="sdpa")
            voices[""] = slow
            x, sr = sf.read(sound, dtype="float32")
            v = slow.create_voice_clone_prompt(ref_audio=(x, sr), ref_text=reference)[0]
            torch.save({"code": v.ref_code.cpu(), "voice": v.ref_spk_embedding.cpu(), "pitch": pitch(x)}, kept)
        v = torch.load(kept)
        voices[who] = (VoiceClonePromptItem(ref_code=v["code"].to("cuda:0"), ref_spk_embedding=v["voice"].to("cuda:0", torch.bfloat16), x_vector_only_mode=False, icl_mode=True, ref_text=reference), v["pitch"])
    return voices[who]


def pitch(x):
    """The middle of the voice, in Hz."""
    f = librosa.yin(x, fmin=60, fmax=600, sr=24000, frame_length=2048, hop_length=512)
    loud = librosa.feature.rms(y=x, frame_length=2048, hop_length=512)[0]
    return float(np.median(f[loud > 0.3 * loud.max()]))


# A graphics card prepares its programs anew for every length of sound, which takes minutes.
# So sound is always made in groups of four, and always in the same length.
BEFORE, LENGTH = 25, 240
decoder = tts.model.speech_tokenizer.model.decoder


@torch.no_grad()
def speak(group, seed):
    torch.manual_seed(seed)
    who = [voice(w["who"])[0] for w in group]
    ids = tts._tokenize_texts([tts._build_assistant_text(w["say"]) for w in group])
    known = tts._tokenize_texts([tts._build_ref_text(reference)])[0]
    codes, _ = tts.model.generate(input_ids=ids, ref_ids=[known] * len(group), voice_clone_prompt=tts._prompt_items_to_voice_clone_prompt(who), languages=["German"] * len(group), non_streaming_mode=False, **tts._merge_generate_kwargs(max_new_tokens=LENGTH - BEFORE))
    out = []
    for i in range(0, len(group), 4):
        # A little of the known voice comes first, so that the sentence does not start with a click.
        part = [torch.cat([v.ref_code[-BEFORE:].to(c.device), c]) for v, c in zip(who[i : i + 4], codes[i : i + 4])]
        full = torch.stack([torch.cat([c, c[-1:].expand(LENGTH - len(c), -1)]) for c in part + part[:1] * (4 - len(part))])
        sound = decoder(full.transpose(1, 2).contiguous())
        step = sound.shape[-1] // LENGTH
        out += [sound[k].reshape(-1)[BEFORE * step : len(c) * step].float().cpu().numpy() for k, c in enumerate(part)]
    return out


def trim(x):
    loud = np.flatnonzero(np.abs(x) > 0.008)
    return x[max(0, loud[0] - 720) : loud[-1] + 1440] if len(loud) else x[:0]


def cut(x, n):
    """Cuts a spoken list into its words, in the middle of the longest silences. None if that is not clear."""
    if n < 2:
        return [x]
    loud = librosa.feature.rms(y=x, frame_length=480, hop_length=120)[0] > 0.012
    gaps, start = [], None
    for i, on in enumerate(loud):
        if on:
            if start:
                gaps.append((i - start, start))
            start = None
        elif start is None:
            start = i
    gaps.sort(reverse=True)
    # The silence between two words has to be clearly longer than the one inside a word, as in "Apfel".
    if len(gaps) < n - 1 or gaps[n - 2][0] * 120 < 2400 or (len(gaps) >= n and gaps[n - 1][0] > 0.7 * gaps[n - 2][0]):
        return None
    at = sorted((start + length / 2) * 120 for length, start in gaps[: n - 1])
    parts = [trim(p) for p in np.split(x, [int(a) for a in at])]
    return parts if all(len(p) > 3600 for p in parts) else None


@torch.no_grad()
def hear(wavs):
    heard = []
    for i in range(0, len(wavs), 16):
        part = wavs[i : i + 16]
        y = [librosa.resample(w, orig_sr=24000, target_sr=16000) for w in part] + [np.zeros(1600, np.float32)] * (16 - len(part))
        f = ears_in(y, sampling_rate=16000, return_tensors="pt").input_features.to("cuda:0", torch.float16)
        out = ears.generate(f, language="de", task="transcribe", max_new_tokens=160)
        heard += [t.strip() for t in ears_in.batch_decode(out, skip_special_tokens=True)[: len(part)]]
    return heard


# --- work ----------------------------------------------------------------------------
wanted = json.load(open(os.path.join(work, "wanted.json"), encoding="utf8"))
report_at = os.path.join(work, "report.json")
report = json.load(open(report_at, encoding="utf8")) if os.path.exists(report_at) else {}
os.makedirs(os.path.join(work, "lines"), exist_ok=True)
best = {}
todo = sorted(wanted, key=lambda w: len(w["say"]))
start = time.time()
for turn in range(tries):
    again = []
    for i in range(0, len(todo), 32):
        group = todo[i : i + 32]
        wavs = [trim(w) for w in speak(group, 1000 * turn + i)]
        for w, x, h in zip(group, wavs, hear(wavs)):
            letters = max(1, len(plain(w["text"])))
            wrong = away(w["text"], h)
            pace = len(x) / 24000 / letters
            high = pitch(x) / voice(w["who"])[1] if len(x) > 4096 else 0
            # Much too slow or too fast, or suddenly another voice.
            odd = pace > (0.16 if letters > 12 else 0.3) or pace < 0.04 or not 0.66 < high < 1.5
            parts = cut(x, len(w["words"])) if w.get("words") else None
            if w.get("words"):
                odd = parts is None
            score = wrong / letters + (1 if odd else 0)
            if w["file"] not in best or score < best[w["file"]]:
                best[w["file"]] = score
                for file, sound in zip([w["file"], *w.get("words", [])], [x, *(parts or [])]):
                    sf.write(os.path.join(work, "lines", file + ".wav"), sound, 24000)
                report[w["file"]] = {**w, "heard": h, "wrong": wrong, "seconds": round(len(x) / 24000, 2), "high": round(high, 2), "odd": bool(odd), "tries": turn + 1}
            if best[w["file"]] > 0:
                again.append(w)
        print(f"try {turn + 1}: {min(i + 32, len(todo))} of {len(todo)}, {len(again)} to repeat, {time.time() - start:.0f} s", flush=True)
        json.dump(report, open(report_at, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    todo = again
    if not todo:
        break
print(f"{len(wanted)} sentences, {len(todo)} were never heard exactly as written")
