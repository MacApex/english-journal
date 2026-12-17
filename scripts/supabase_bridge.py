#!/usr/bin/env python3
"""
Lightweight zero-dependency Supabase HTTPS bridge for scheduled Mac Mini automations.
Reads SUPABASE_EMAIL and SUPABASE_PASSWORD from local gitignored .env.automation (chmod 600),
authenticates as Janice (teacher role with RLS write access), and provides reliable subcommands:
  - dump              : Print Justin's latest progress, events, entries, custom vocab & reports as JSON
  - add-vocab  <file> : Upsert array of {word, meaning, added_date} into public.custom_vocab
  - add-entry  <file> : Upsert array of {id, entry_date, original, corrected, note, topic, grammar_errors}
  - save-report <file>: Upsert daily feedback report JSON into public.daily_reports (Realtime to student UI)
"""
import argparse
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request

def build_ssl_context():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    if os.path.exists("/etc/ssl/cert.pem"):
        return ssl.create_default_context(cafile="/etc/ssl/cert.pem")
    return ssl.create_default_context()

SSL_CTX = build_ssl_context()

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_FILE = os.path.join(PROJECT_DIR, ".env.automation")

SUPABASE_URL = "https://zhqbwalnnknkozsqiapt.supabase.co"
SUPABASE_ANON_KEY = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."
    "eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpocWJ3YWxubmtua296c3FpYXB0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MTYwMzAsImV4cCI6MjExMjk5MjAzMH0."
    "fyX4Vvv_pgR-5qfkfgauGI6Wcrjsu6mM_XMP7L28qaw"
)


def load_env():
    env = {}
    if os.path.exists(ENV_FILE):
        with open(ENV_FILE, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    email = os.environ.get("SUPABASE_EMAIL") or env.get("SUPABASE_EMAIL")
    password = os.environ.get("SUPABASE_PASSWORD") or env.get("SUPABASE_PASSWORD")
    if not email or not password:
        raise RuntimeError(f"Missing SUPABASE_EMAIL / SUPABASE_PASSWORD in {ENV_FILE}")
    return email, password


def api_request(method, path, token=None, body=None, prefer=None):
    url = SUPABASE_URL + path
    headers = {
        "apikey": SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if prefer:
        headers["Prefer"] = prefer
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20, context=SSL_CTX) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else None
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {e.code} on {method} {path}: {err_body}")


def login():
    email, password = load_env()
    res = api_request(
        "POST",
        "/auth/v1/token?grant_type=password",
        body={"email": email, "password": password},
    )
    return res["access_token"], res["user"]["id"]


def cmd_dump(token):
    progress = api_request("GET", "/rest/v1/learning_progress?id=eq.justin-main&select=version,progress,updated_at", token)
    entries = api_request("GET", "/rest/v1/journal_entries?select=id,entry_date,original,corrected,note,topic,grammar_errors&order=entry_date.desc,created_at.desc&limit=15", token)
    vocab = api_request("GET", "/rest/v1/custom_vocab?select=word,meaning,added_date&order=created_at.desc", token)
    events = api_request("GET", "/rest/v1/practice_events?select=event_type,module,item_key,payload,is_correct,created_at&order=created_at.desc&limit=40", token)
    reports = api_request("GET", "/rest/v1/daily_reports?select=report_date,headline,score_label,stats&order=report_date.desc&limit=5", token)
    feedback = api_request("GET", "/rest/v1/teacher_feedback?select=target_type,target_id,content,created_at&order=created_at.desc&limit=10", token)
    print(json.dumps({
        "progress_row": progress[0] if progress else None,
        "recent_entries": entries or [],
        "custom_vocab": vocab or [],
        "recent_events": events or [],
        "recent_reports": reports or [],
        "recent_feedback": feedback or [],
    }, ensure_ascii=False, indent=2))


def cmd_add_vocab(token, user_id, json_path):
    with open(json_path, "r", encoding="utf-8") as f:
        items = json.load(f)
    if isinstance(items, dict):
        items = [items]
    rows = []
    for it in items:
        rows.append({
            "word": it["word"].strip(),
            "meaning": it["meaning"].strip(),
            "added_date": it["added_date"],
            "added_by": user_id,
        })
    res = api_request(
        "POST",
        "/rest/v1/custom_vocab?on_conflict=word",
        token=token,
        body=rows,
        prefer="resolution=ignore-duplicates,return=representation",
    )
    print(json.dumps({"ok": True, "inserted": res or []}, ensure_ascii=False))


def cmd_add_entry(token, user_id, json_path):
    with open(json_path, "r", encoding="utf-8") as f:
        items = json.load(f)
    if isinstance(items, dict):
        items = [items]
    rows = []
    for it in items:
        rows.append({
            "id": it["id"],
            "entry_date": it["entry_date"],
            "original": it["original"].strip(),
            "corrected": it.get("corrected", it["original"]).strip(),
            "note": it.get("note", "").strip(),
            "topic": it.get("topic", "日常交流"),
            "grammar_errors": it.get("grammar_errors", []),
            "created_by": user_id,
        })
    res = api_request(
        "POST",
        "/rest/v1/journal_entries?on_conflict=id",
        token=token,
        body=rows,
        prefer="resolution=ignore-duplicates,return=representation",
    )
    print(json.dumps({"ok": True, "inserted": res or []}, ensure_ascii=False))


def cmd_save_report(token, json_path):
    with open(json_path, "r", encoding="utf-8") as f:
        rep = json.load(f)
    res = api_request(
        "POST",
        "/rest/v1/daily_reports?on_conflict=report_date",
        token=token,
        body=[rep],
        prefer="resolution=merge-duplicates,return=representation",
    )
    print(json.dumps({"ok": True, "report": (res or [None])[0]}, ensure_ascii=False))


def main():
    parser = argparse.ArgumentParser(description="Supabase HTTPS bridge for Mac Mini automations")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("dump")
    p_v = sub.add_parser("add-vocab")
    p_v.add_argument("json_file")
    p_e = sub.add_parser("add-entry")
    p_e.add_argument("json_file")
    p_r = sub.add_parser("save-report")
    p_r.add_argument("json_file")

    args = parser.parse_args()
    token, user_id = login()
    if args.cmd == "dump":
        cmd_dump(token)
    elif args.cmd == "add-vocab":
        cmd_add_vocab(token, user_id, args.json_file)
    elif args.cmd == "add-entry":
        cmd_add_entry(token, user_id, args.json_file)
    elif args.cmd == "save-report":
        cmd_save_report(token, args.json_file)


if __name__ == "__main__":
    main()
