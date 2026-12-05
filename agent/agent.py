#!/usr/bin/env python3
"""OAuth setup investigator — batch CLI.

Runs the same two-pass agent as the website (research with web search, then a
critic pass) and writes one JSON guide per app into guides/. Used to grow the
library towards 100 apps; every guide still gets a human spot-check before it is
added to data/guides.js.

Usage:
  export GEMINI_API_KEY=...        # or ANTHROPIC_API_KEY=...
  python agent/agent.py "HubSpot" "Airtable"
  python agent/agent.py --file agent/apps.txt --limit 10
"""
import argparse
import json
import os
import pathlib
import re
import sys
import time

import requests

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROMPT = (ROOT / "agent" / "prompt.md").read_text(encoding="utf-8")
CRITIC = (ROOT / "agent" / "critic.md").read_text(encoding="utf-8")
OUT = ROOT / "guides"


def call_gemini(prompt, search, model, key):
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2}}
    if search:
        body["tools"] = [{"google_search": {}}]
    else:
        body["generationConfig"]["responseMimeType"] = "application/json"
    r = requests.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        headers={"x-goog-api-key": key, "Content-Type": "application/json"},
        json=body, timeout=180)
    r.raise_for_status()
    c = r.json()["candidates"][0]
    gm = c.get("groundingMetadata", {})
    text = "".join(p.get("text", "") for p in c.get("content", {}).get("parts", []))
    sources = [{"title": ch["web"].get("title", "source"), "url": ch["web"]["uri"]}
               for ch in gm.get("groundingChunks", []) if ch.get("web", {}).get("uri")]
    return text, gm.get("webSearchQueries", []), sources


def call_anthropic(prompt, search, model, key):
    body = {"model": model, "max_tokens": 8000,
            "messages": [{"role": "user", "content": prompt}]}
    if search:
        body["tools"] = [{"type": "web_search_20250305", "name": "web_search", "max_uses": 8}]
    r = requests.post("https://api.anthropic.com/v1/messages",
                      headers={"x-api-key": key, "anthropic-version": "2023-06-01",
                               "content-type": "application/json"},
                      json=body, timeout=300)
    r.raise_for_status()
    blocks = r.json()["content"]
    queries = [b["input"].get("query") for b in blocks if b["type"] == "server_tool_use"]
    sources = [{"title": x.get("title", "source"), "url": x["url"]}
               for b in blocks if b["type"] == "web_search_tool_result"
               for x in (b["content"] if isinstance(b["content"], list) else []) if x.get("url")]
    text = "\n".join(b["text"] for b in blocks if b["type"] == "text")
    return text, queries, sources


def parse_json(text):
    s = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.I).strip()
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def investigate(app, provider, model, key):
    call = call_gemini if provider == "gemini" else call_anthropic
    t0 = time.time()
    text, queries, sources = call(PROMPT.replace("{{APP}}", app).replace("{{WEBSITE}}", ""), True, model, key)
    draft = parse_json(text)
    try:
        ctext, _, _ = call(CRITIC + json.dumps(draft), False, model, key)
        draft = parse_json(ctext)
    except Exception as e:  # keep the draft if the critic fails
        print(f"  critic failed: {e}", file=sys.stderr)
    for e in draft.get("evidence", []):
        if e.get("status") == "tested":  # only the browser agent may claim "tested"
            e["status"] = "unverified"
    seen = {s.get("url") for s in draft.get("sources", [])}
    draft.setdefault("sources", []).extend(s for s in sources if s["url"] not in seen)
    draft["_meta"] = {"provider": provider, "model": model, "searches": len(queries),
                      "queries": queries, "seconds": round(time.time() - t0),
                      "generated_at": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime())}
    return draft


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("apps", nargs="*")
    ap.add_argument("--file")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--provider", choices=["gemini", "anthropic"])
    ap.add_argument("--model")
    a = ap.parse_args()

    provider = a.provider or ("anthropic" if os.getenv("ANTHROPIC_API_KEY") and not os.getenv("GEMINI_API_KEY") else "gemini")
    key = os.getenv("GEMINI_API_KEY" if provider == "gemini" else "ANTHROPIC_API_KEY")
    if not key:
        sys.exit("Set GEMINI_API_KEY or ANTHROPIC_API_KEY")
    model = a.model or ("gemini-3.5-flash" if provider == "gemini" else "claude-sonnet-5-5")

    apps = list(a.apps)
    if a.file:
        apps += [l.strip() for l in pathlib.Path(a.file).read_text().splitlines() if l.strip() and not l.startswith("#")]
    if a.limit:
        apps = apps[: a.limit]
    OUT.mkdir(exist_ok=True)
    for app in apps:
        slug = re.sub(r"[^a-z0-9]+", "-", app.lower()).strip("-")
        dest = OUT / f"{slug}.json"
        if dest.exists():
            print(f"skip {app} (exists)")
            continue
        print(f"→ {app}")
        try:
            g = investigate(app, provider, model, key)
            dest.write_text(json.dumps(g, indent=2, ensure_ascii=False), encoding="utf-8")
            print(f"  ✓ difficulty {g.get('difficulty')}/5, {len(g.get('steps', []))} steps, {g['_meta']['searches']} searches")
        except Exception as e:
            print(f"  ✗ {e}", file=sys.stderr)


if __name__ == "__main__":
    main()
