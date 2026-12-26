# /// script
# requires-python = ">=3.10"
# dependencies = ["scrapling[fetchers]>=0.5.1"]
# ///
"""Save every song in the A-Z index of suaranafiri.giii-japan.org as JSON lines (personal use).
Plain HTTP only, 3 s between requests, no anti-bot bypass. Resumable: songs already in the file are skipped.
Run: uv run scripts/suaranafiri.py   -> appends to scripts/suaranafiri.jsonl
Then: npx tsx --env-file=.env.local scripts/import.mts --jsonl scripts/suaranafiri.jsonl [--save]
"""
import json
import re
import string
import time
from html import unescape
from pathlib import Path

from scrapling.fetchers import Fetcher

from scrape import suaranafiri

BASE = "https://suaranafiri.giii-japan.org"
OUT = Path(__file__).parent / "suaranafiri.jsonl"


def get(url):
    time.sleep(3)
    page = Fetcher.get(url, timeout=30)
    if page.status != 200:
        raise RuntimeError(f"HTTP {page.status}")
    return page


done = {json.loads(l)["url"] for l in OUT.read_text().splitlines()} if OUT.exists() else set()
songs = {}  # url -> writer in the index
ROW = re.compile(r'<a href="([^"]*/song/index/\d+)">.*?<td class=.col2.>(.*?)</td>', re.S)
for letter in string.ascii_uppercase:
    before, page_no, pages, total = len(songs), 1, 1, 0
    while page_no <= pages:
        # the index shows 30 songs a page
        url = f"{BASE}/search/letter/{letter}" + (f"/i_text/ASC/{page_no}/{total}" if page_no > 1 else "")
        try:
            html = get(url).body
        except Exception as e:
            print(f"! {url}: {str(e)[:120]}", flush=True)
            break
        html = html.decode("utf-8", "replace") if isinstance(html, bytes) else str(html)
        if m := re.search(r"Page \d+ of (\d+) \((\d+) records", html):
            pages, total = int(m[1]), int(m[2])
        for href, writer in ROW.findall(html):
            songs[href] = unescape(re.sub(r"\s+", " ", writer)).strip()
        page_no += 1
    print(f"{letter}: {len(songs) - before} dari {total}", flush=True)

todo = [u for u in songs if u not in done]
print(f"{len(songs)} lagu di indeks, {len(todo)} belum diambil", flush=True)
bad = 0
with OUT.open("a") as out:
    for n, url in enumerate(todo, 1):
        try:
            song = suaranafiri(get(url))
        except Exception as e:  # network hiccup: the next run picks it up
            song, why = None, str(e)[:120]
        else:
            why = "format tidak dikenali"
        if not song:
            bad += 1
            print(f"! {url}: {why}", flush=True)
            continue
        song["artist"] = song["artist"] or songs[url]
        lang = "jpn" if re.search(r"[\u3040-\u30ff]", song["text"]) else "ind"  # import.mts takes ind and eng
        out.write(json.dumps({"url": url, **song, "lang": lang}, ensure_ascii=False) + "\n")
        out.flush()
        if n % 25 == 0:
            print(f"[{n}/{len(todo)}]", flush=True)
print(f"Selesai: {len(todo) - bad} tersimpan, {bad} gagal", flush=True)
