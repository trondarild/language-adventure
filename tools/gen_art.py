#!/usr/bin/env python3
"""Generate one image with the Gemini image API and save it as PNG.

Usage: gen_art.py OUT.png ASPECT PROMPT [REFERENCE.png ...]
The API key is read from GEMINI_API_KEY. Reference images are sent first,
for style consistency across assets.
"""
import base64, io, json, os, sys, urllib.request

from PIL import Image

MODEL = os.environ.get("ART_MODEL", "gemini-3.1-flash-lite-image")
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"

def main():
    out, aspect, prompt, *refs = sys.argv[1:]
    parts = []
    for r in refs:
        parts.append({"inline_data": {"mime_type": Image.open(r).get_format_mimetype(),
                      "data": base64.b64encode(open(r, "rb").read()).decode()}})
    parts.append({"text": prompt})
    body = {"contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"],
                                 "imageConfig": {"aspectRatio": aspect}}}
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json",
                 "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    try:
        resp = json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:600]}")
    for cand in resp.get("candidates", []):
        for p in cand.get("content", {}).get("parts", []):
            d = p.get("inlineData") or p.get("inline_data")
            if d:
                # the API may return JPEG; re-encode to match the output extension
                Image.open(io.BytesIO(base64.b64decode(d["data"]))).save(out)
                print("saved", out)
                return
    sys.exit("no image in response: " + json.dumps(resp)[:600])

main()
