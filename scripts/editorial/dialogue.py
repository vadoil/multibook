"""Render approved Russian dialogue line by line. Reuse identical takes."""
import argparse
import base64
import hashlib
import json
import os
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

VOICES = {"m": "JBFqnCBsd6RMkjVDRZzb", "w": "EXAVITQu4vr4xnSDxMaL"}


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def render(actor, text, cache, execute):
    voice = VOICES[actor]
    if not isinstance(text, str) or not text.strip() or len(text) > 500:
        raise ValueError("Проверьте длину реплики")
    payload = json.dumps(dict(text=text, model_id="eleven_multilingual_v2", language_code="ru",
        voice_settings=dict(stability=.37, similarity_boost=.78, style=.26,
                            use_speaker_boost=True, speed=1.04)), ensure_ascii=False).encode()
    target = cache / hashlib.sha256(voice.encode() + payload).hexdigest()
    if (target / "line.mp3").is_file() and (target / "alignment.json").is_file():
        return str(target)
    if not execute:
        return None
    key = os.environ.get("ELEVENLABS_API_KEY") or (Path.home() / "Library/Application Support/Frontime/voice/key").read_text().strip()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/" + voice +
        "/with-timestamps?output_format=mp3_44100_128", payload,
        {"xi-api-key": key, "Content-Type": "application/json"})
    try:
        with urllib.request.build_opener(Direct()).open(req, timeout=90) as response:
            take = json.load(response)
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"ElevenLabs вернул HTTP {exc.code}. Проверьте доступ и лимит.") from None
    audio = base64.b64decode(take["audio_base64"], validate=True)
    if not audio or not take["alignment"]["character_end_times_seconds"]:
        raise ValueError("Нет звука или разметки")
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache) as folder:
        tmp = Path(folder)
        (tmp / "line.mp3").write_bytes(audio)
        (tmp / "alignment.json").write_text(json.dumps(take["alignment"], ensure_ascii=False))
        tmp.rename(target)
    return str(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lines", type=Path, help='JSON вида [["w","Реплика"],["m","Ответ"]]')
    parser.add_argument("--cache", type=Path, default=Path("output/voice-cache"))
    parser.add_argument("--render", action="store_true", help="Запросить недостающие реплики за кредиты")
    args = parser.parse_args()
    lines = json.loads(args.lines.read_text())
    pending = [render(w, t, args.cache, False) for w, t in lines]
    print(json.dumps(dict(new_characters=sum(len(t) for (_, t), p in zip(lines, pending) if not p),
                          takes=[render(w, t, args.cache, True) for w, t in lines] if args.render else pending)))
