#!/usr/bin/env python3
"""
Incremental Neural TTS audio generator for Justin's daily automated content updates.
Reads js/data.js, js/daily-feed.js, and optional extra JSON (--extra-json),
synthesizes ONLY missing words/sentences via edge-tts (en-US-JennyNeural) + afconvert,
updates js/audio-manifest.js, and bumps cache-busting query strings in index.html.
"""
import argparse
import asyncio
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile

# Ensure macOS Python.org installs (e.g. Python 3.14) always have valid TLS root CAs for aiohttp/edge-tts
if not os.environ.get("SSL_CERT_FILE"):
    try:
        import certifi
        os.environ["SSL_CERT_FILE"] = certifi.where()
    except Exception:
        if os.path.exists("/etc/ssl/cert.pem"):
            os.environ["SSL_CERT_FILE"] = "/etc/ssl/cert.pem"

import edge_tts

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_DIR = os.path.join(PROJECT_DIR, "audio")
VOCAB_DIR = os.path.join(AUDIO_DIR, "vocab")
SENT_DIR = os.path.join(AUDIO_DIR, "sentences")
MANIFEST_PATH = os.path.join(PROJECT_DIR, "js", "audio-manifest.js")
INDEX_PATH = os.path.join(PROJECT_DIR, "index.html")
VOICE = "en-US-JennyNeural"


def norm_key(text: str) -> str:
    clean = re.sub(r"\s*\([^)]*\)", "", str(text or ""))
    clean = re.sub(r"（[^）]*）", "", clean)
    return re.sub(r"\s+", " ", clean.strip()).lower()


def slug_for(text: str, prefix: str) -> str:
    clean = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:28]
    h = hashlib.md5(text.encode("utf-8")).hexdigest()[:6]
    return f"{prefix}_{clean}_{h}" if clean else f"{prefix}_{h}"


def find_node_bin() -> str:
    found = shutil.which("node")
    if found:
        return found
    for cand in [
        "/usr/local/bin/node",
        "/opt/homebrew/bin/node",
        os.path.expanduser("~/.local/bin/node"),
    ]:
        if os.path.exists(cand):
            return cand
    nvm_dir = os.path.expanduser("~/.nvm/versions/node")
    if os.path.isdir(nvm_dir):
        versions = sorted(os.listdir(nvm_dir), reverse=True)
        for v in versions:
            cand = os.path.join(nvm_dir, v, "bin", "node")
            if os.path.exists(cand):
                return cand
    return "node"


NODE_BIN = find_node_bin()


def load_existing_manifest() -> dict:
    node_code = (
        "const fs=require('fs'),vm=require('vm');"
        f"const code=fs.readFileSync({json.dumps(MANIFEST_PATH)},'utf8');"
        "const ctx={window:{}};vm.runInNewContext(code,ctx);"
        "console.log(JSON.stringify(ctx.window.AUDIO_MANIFEST||{}));"
    )
    raw = subprocess.check_output([NODE_BIN, "-e", node_code], text=True)
    return json.loads(raw)


def collect_daily_texts(extra_json_path=None):
    node_code = f"""
const fs = require('fs'), vm = require('vm');
const ctx = {{ window: {{}} }};
vm.runInNewContext(fs.readFileSync({json.dumps(os.path.join(PROJECT_DIR, 'js/daily-feed.js'))}, 'utf8'), ctx);
const F = ctx.window.DAILY_FEED || {{}};
const sentences = [];
const allLessons = [...(F.activeLessons || []), ...(F.extraLessons || [])];
for (const l of allLessons) {{
  const pickAns = l[4][l[5]] === '不填' ? '' : l[4][l[5]];
  sentences.push(l[3].replace('___', pickAns).replace(/\\s+/g, ' ').trim());
  sentences.push(l[7].replace('___', l[8]).replace(/\\s*\\([^)]*\\)/g, '').replace(/（[^）]*）/g, '').replace(/\\s+/g, ' ').trim());
}}
for (const q of (F.dailyQuiz || [])) {{
  sentences.push(q[0].replace('___', q[1]).replace(/\\s*\\([^)]*\\)/g, '').replace(/（[^）]*）/g, '').replace(/\\s+/g, ' ').trim());
}}
console.log(JSON.stringify({{ words: [], sentences }}));
"""
    raw = subprocess.check_output([NODE_BIN, "-e", node_code], text=True)
    out = json.loads(raw)
    if extra_json_path and os.path.exists(extra_json_path):
        with open(extra_json_path, "r", encoding="utf-8") as f:
            extra = json.load(f)
        out["words"].extend(extra.get("words", []))
        out["sentences"].extend(extra.get("sentences", []))
    return out


async def synth_clip(sem, text: str, m4a_abs: str, temp_dir: str, rate: str):
    async with sem:
        h = hashlib.md5(text.encode("utf-8")).hexdigest()[:10]
        mp3_tmp = os.path.join(temp_dir, f"{h}.mp3")
        wav_tmp = os.path.join(temp_dir, f"{h}.wav")
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate=rate)
                await comm.save(mp3_tmp)
                break
            except Exception:
                if attempt == 4:
                    raise
                await asyncio.sleep(1.5 * (attempt + 1))
        subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@24000", mp3_tmp, wav_tmp], check=True)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", wav_tmp, m4a_abs], check=True)


def bump_cache_version():
    tag = datetime.datetime.now().strftime("%Y%m%d-%H%M")
    with open(INDEX_PATH, "r", encoding="utf-8") as f:
        html = f.read()
    updated = re.sub(r"\?v=[0-9A-Za-z._-]+", f"?v={tag}", html)
    with open(INDEX_PATH, "w", encoding="utf-8") as f:
        f.write(updated)
    return tag


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--extra-json", help="Optional JSON file with {words: [...], sentences: [...]}")
    args = parser.parse_args()

    os.makedirs(VOCAB_DIR, exist_ok=True)
    os.makedirs(SENT_DIR, exist_ok=True)

    manifest = load_existing_manifest()
    items = collect_daily_texts(args.extra_json)
    temp_dir = tempfile.mkdtemp(prefix="daily_tts_")
    sem = asyncio.Semaphore(4)
    tasks = []
    added = 0

    try:
        for w in items["words"]:
            k = norm_key(w)
            if not k or k in manifest:
                continue
            slug = slug_for(w, "vd")
            rel = f"./audio/vocab/{slug}.m4a"
            manifest[k] = rel
            tasks.append(synth_clip(sem, w.strip(), os.path.join(VOCAB_DIR, f"{slug}.m4a"), temp_dir, "-10%"))
            added += 1

        for s in items["sentences"]:
            k = norm_key(s)
            if not k or k in manifest:
                continue
            slug = slug_for(s, "sd")
            rel = f"./audio/sentences/{slug}.m4a"
            manifest[k] = rel
            tasks.append(synth_clip(sem, s.strip(), os.path.join(SENT_DIR, f"{slug}.m4a"), temp_dir, "-8%"))
            added += 1

        if tasks:
            await asyncio.gather(*tasks)
            manifest_js = "// Auto-generated by tts-pipeline (edge-tts en-US-JennyNeural + macOS afconvert)\n"
            manifest_js += "window.AUDIO_MANIFEST = " + json.dumps(manifest, ensure_ascii=False, indent=2) + ";\n"
            with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
                f.write(manifest_js)

        ver = bump_cache_version()
        print(f"DAILY_AUDIO_SYNC_OK: added={added}, cache_version={ver}")
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    asyncio.run(main())
