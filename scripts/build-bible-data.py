"""Build 66-book IRV Telugu (2019) + English KJV split JSON datasets and curated presets."""
from __future__ import annotations

import io
import json
import re
import unicodedata
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
PUBLIC_BIBLE_DIR = ROOT_DIR / "public" / "bible"
IRV_TE_DIR = PUBLIC_BIBLE_DIR / "irv-te"
EN_KJV_DIR = PUBLIC_BIBLE_DIR / "en-kjv"
TMP_BIBLE_DIR = ROOT_DIR / "tmp" / "raw-bible"
BOOKS_META_PATH = PUBLIC_BIBLE_DIR / "books.json"

HEADERS = {"User-Agent": "telugu-church-poster-studio/1.0"}

IRV_TE_TRANSLATION = "IRV Telugu (2019)"
IRV_TE_LICENSE = "CC BY-SA 4.0"
IRV_TE_ATTRIBUTION = "Bridge Connectivity Solutions Pvt. Ltd. (CC BY-SA 4.0)"

EN_KJV_TRANSLATION = "King James Version (KJV)"
EN_KJV_LICENSE = "Public Domain"
EN_KJV_ATTRIBUTION = "Public Domain (Authorized King James Version)"

CURATED_SPECS: list[tuple[str, str, str, str, str, int, int, int]] = [
    # (id, templateId, labelTe, labelEn, bookCode, chapter, verseStart, verseEnd)
    ("sun-psa-95-6", "sunday-worship", "ఆరాధన పిలుపు", "Call to Worship", "19-PSA", 95, 6, 6),
    ("sun-psa-100-4", "sunday-worship", "కృతజ్ఞతా ఆరాధన", "Thanksgiving Worship", "19-PSA", 100, 4, 4),
    ("sun-jhn-4-24", "sunday-worship", "ఆత్మతో సత్యముతో", "Spirit & Truth", "43-JHN", 4, 24, 24),
    ("sun-psa-122-1", "sunday-worship", "ప్రభువు మందిరము", "House of the Lord", "19-PSA", 122, 1, 1),

    ("fast-jol-2-12", "fasting-prayer", "ఉపవాస పశ్చాత్తాపం", "Return With Fasting", "29-JOL", 2, 12, 12),
    ("fast-isa-58-6", "fasting-prayer", "దేవునికిష్టమైన ఉపవాసం", "True Fasting", "23-ISA", 58, 6, 6),
    ("fast-2ch-7-14", "fasting-prayer", "తగ్గింపు ప్రార్థన", "Humble Prayer", "14-2CH", 7, 14, 14),
    ("fast-mat-6-17-18", "fasting-prayer", "రహస్య ఉపవాసం", "Secret Fasting", "40-MAT", 6, 17, 18),

    ("night-psa-63-6", "all-night-prayer", "రాత్రి జాగరణ ధ్యానం", "Night Watch Meditation", "19-PSA", 63, 6, 6),
    ("night-luk-6-12", "all-night-prayer", "రాత్రంతయు ప్రార్థన", "All-Night Prayer", "42-LUK", 6, 12, 12),
    ("night-psa-119-62", "all-night-prayer", "అర్ధరాత్రి స్తుతి", "Midnight Praise", "19-PSA", 119, 62, 62),
    ("night-psa-121-4", "all-night-prayer", "నిద్రపోని కాపరి", "Sleepless Keeper", "19-PSA", 121, 4, 4),

    ("house-psa-127-1", "house-dedication", "యెహోవా కట్టని యిల్లు", "Lord Builds the House", "19-PSA", 127, 1, 1),
    ("house-jos-24-15", "house-dedication", "నా కుటుంబము సేవ", "My House Serves the Lord", "06-JOS", 24, 15, 15),
    ("house-luk-19-9", "house-dedication", "ఇంటికి రక్షణ", "Salvation to This House", "42-LUK", 19, 9, 9),
    ("house-pro-24-3", "house-dedication", "జ్ఞానముతో ఇల్లు", "Built by Wisdom", "20-PRO", 24, 3, 3),

    ("rev-jhn-3-16", "revival-gospel", "దేవుని ప్రేమ సువార్త", "God So Loved the World", "43-JHN", 3, 16, 16),
    ("rev-rom-1-16", "revival-gospel", "సువార్త శక్తి", "Power of the Gospel", "45-ROM", 1, 16, 16),
    ("rev-act-1-8", "revival-gospel", "పరిశుద్ధాత్మ శక్తి", "Holy Spirit Witness", "44-ACT", 1, 8, 8),
    ("rev-isa-60-1", "revival-gospel", "లేచి తేజరిల్లుము", "Arise and Shine", "23-ISA", 60, 1, 1),

    ("vbs-pro-22-6", "vbs-announcement", "బాలుని మార్గము", "Train Up a Child", "20-PRO", 22, 6, 6),
    ("vbs-mat-19-14", "vbs-announcement", "చిన్నపిల్లల ఆహ్వానం", "Let Children Come", "40-MAT", 19, 14, 14),
    ("vbs-psa-119-105", "vbs-announcement", "పాదములకు దీపము", "Lamp Unto My Feet", "19-PSA", 119, 105, 105),
    ("vbs-2ti-3-15", "vbs-announcement", "బాల్యము నుండి వాక్యం", "Scriptures From Childhood", "55-2TI", 3, 15, 15),

    ("bday-num-6-24-26", "birthday-blessing", "యాజక ఆశీర్వాదం", "Priestly Blessing", "04-NUM", 6, 24, 26),
    ("bday-psa-91-11", "birthday-blessing", "దూతల కాపుదల", "Angelic Protection", "19-PSA", 91, 11, 11),
    ("bday-jer-29-11", "birthday-blessing", "శుభ భవిష్యత్తు", "Plans for Hope & Future", "24-JER", 29, 11, 11),
    ("bday-psa-20-4", "birthday-blessing", "హృదయ వాంఛ నెరవేర్పు", "Heart's Desire Granted", "19-PSA", 20, 4, 4),

    ("mem-jhn-11-25", "condolence-memorial", "పునరుత్థానము జీవము", "Resurrection & Life", "43-JHN", 11, 25, 25),
    ("mem-rev-14-13", "condolence-memorial", "ప్రభువునందు నిద్రించినవారు", "Blessed in the Lord", "66-REV", 14, 13, 13),
    ("mem-1th-4-14", "condolence-memorial", "పునరుత్థాన నిరీక్షణ", "Hope of Resurrection", "52-1TH", 4, 14, 14),
    ("mem-psa-23-4", "condolence-memorial", "గాఢాంధకార లోయలో తోడు", "Comfort in the Valley", "19-PSA", 23, 4, 4),

    ("serm-mat-11-28", "sermon-takeaway", "విశ్రాంతి వాగ్దానం", "Rest for the Weary", "40-MAT", 11, 28, 28),
    ("serm-php-4-13", "sermon-takeaway", "క్రీస్తులో బలం", "Strength in Christ", "50-PHP", 4, 13, 13),
    ("serm-rom-8-28", "sermon-takeaway", "సమస్తము మేలుకొరకే", "All Things for Good", "45-ROM", 8, 28, 28),
    ("serm-1co-13-4", "sermon-takeaway", "ప్రేమ స్వభావం", "Nature of Love", "46-1CO", 13, 4, 4),
]


def nfc(text: str) -> str:
    # Preserve ZWJ (\u200d) and ZWNJ (\u200c) while canonicalizing combining marks
    cleaned = re.sub(r"[ \t\r\n]+", " ", text).strip()
    return unicodedata.normalize("NFC", cleaned)


def fetch_bytes(url: str, cache_name: str | None = None, timeout: int = 45) -> bytes:
    if cache_name:
        cached = TMP_BIBLE_DIR / cache_name
        if cached.exists() and cached.stat().st_size > 100:
            return cached.read_bytes()
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
    if cache_name:
        TMP_BIBLE_DIR.mkdir(parents=True, exist_ok=True)
        (TMP_BIBLE_DIR / cache_name).write_bytes(data)
    return data


def clean_usfm_fragment(raw: str) -> str:
    # Remove footnotes, endnotes, cross-references, and section references completely
    s = re.sub(r"\\(?:f|fe|x|rq)\b.*?\\(?:f|fe|x|rq)\*", " ", raw, flags=re.DOTALL)
    # Replace word-level attribute markup \w word|strong="..."\w* -> word
    s = re.sub(r"\\\+?w\s+([^|\\]+)(?:\|[^\\]*)?\\\+?w\*", r"\1", s)
    # Remove remaining milestone / closing / opening USFM tags
    s = re.sub(r"\\\+?[a-zA-Z0-9_-]+\*?", " ", s)
    # Remove stray pilcrow paragraph markers (¶) from KJV USFM
    s = s.replace("\u00b6", " ")
    # Remove stray pipes or braces from USFM attributes
    s = re.sub(r"\|[^\s]*", "", s)
    # Collapse spaces before punctuation left by stripped footnotes/markers
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    return nfc(s)


def parse_usfm_book(usfm_text: str) -> dict[str, dict[str, str]]:
    chapters: dict[str, dict[str, str]] = {}
    current_chapter: str | None = None
    current_verse: str | None = None
    verse_buf: list[str] = []

    def flush_verse() -> None:
        nonlocal verse_buf
        if current_chapter and current_verse and verse_buf:
            text = clean_usfm_fragment(" ".join(verse_buf))
            if text:
                chapters.setdefault(current_chapter, {})[current_verse] = text
        verse_buf = []

    # Tokenize by lines and preserve paragraph/poetry text while ignoring header/section markers
    skip_markers = {
        "\\id", "\\ide", "\\sts", "\\rem", "\\h", "\\toc1", "\\toc2", "\\toc3",
        "\\mt", "\\mt1", "\\mt2", "\\mt3", "\\ms", "\\ms1", "\\ms2", "\\mr",
        "\\s", "\\s1", "\\s2", "\\s3", "\\r", "\\d", "\\sp", "\\cl",
    }

    for line in usfm_text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        first_tok = stripped.split(None, 1)[0]
        if first_tok in skip_markers:
            flush_verse()
            current_verse = None
            continue

        # Handle \c chapter markers
        c_match = re.match(r"^\\c\s+(\d+)", stripped)
        if c_match:
            flush_verse()
            current_chapter = c_match.group(1)
            current_verse = None
            chapters.setdefault(current_chapter, {})
            continue

        if current_chapter is None:
            continue

        # Split inline \v N markers within a line
        parts = re.split(r"(\\v\s+\d+(?:-\d+)?\b)", stripped)
        for part in parts:
            v_match = re.match(r"^\\v\s+(\d+)(?:-\d+)?$", part.strip())
            if v_match:
                flush_verse()
                current_verse = v_match.group(1)
            elif current_verse is not None:
                verse_buf.append(part)

    flush_verse()
    return chapters


def fetch_from_usfm_zip(
    zip_url: str,
    cache_name: str,
    books_meta: list[dict[str, Any]],
) -> dict[str, dict[str, dict[str, str]]]:
    raw_zip = fetch_bytes(zip_url, cache_name=cache_name, timeout=90)
    by_short_code: dict[str, dict[str, dict[str, str]]] = {}

    with zipfile.ZipFile(io.BytesIO(raw_zip)) as zf:
        usfm_names = [
            n for n in zf.namelist()
            if n.lower().endswith((".usfm", ".sfm"))
        ]
        for name in usfm_names:
            text = zf.read(name).decode("utf-8", errors="replace")
            id_match = re.search(r"^\\id\s+([A-Z0-9]{3})\b", text, flags=re.MULTILINE)
            if not id_match:
                continue
            short_code = id_match.group(1).upper()
            parsed = parse_usfm_book(text)
            if parsed:
                by_short_code[short_code] = parsed

    result: dict[str, dict[str, dict[str, str]]] = {}
    for meta in books_meta:
        short = meta["code"].split("-", 1)[1].upper()
        if short in by_short_code:
            result[meta["code"]] = by_short_code[short]
    return result


def extract_helloao_verse_text(content_items: list[Any]) -> str:
    chunks: list[str] = []
    for item in content_items:
        if isinstance(item, str):
            chunks.append(item)
        elif isinstance(item, dict):
            if "noteId" in item:
                continue
            if "text" in item and isinstance(item["text"], str):
                chunks.append(item["text"])
            elif item.get("lineBreak"):
                chunks.append(" ")
    return nfc(" ".join(chunks))


def fetch_helloao_translation(
    translation_id: str,
    books_meta: list[dict[str, Any]],
) -> dict[str, dict[str, dict[str, str]]]:
    result: dict[str, dict[str, dict[str, str]]] = {m["code"]: {} for m in books_meta}
    tasks: list[tuple[str, str, int]] = []
    for meta in books_meta:
        short = meta["code"].split("-", 1)[1].upper()
        for ch in range(1, meta["chapters"] + 1):
            tasks.append((meta["code"], short, ch))

    def fetch_chapter(book_code: str, short: str, ch: int) -> tuple[str, str, dict[str, str]]:
        url = f"https://bible.helloao.org/api/{translation_id}/{short}/{ch}.json"
        payload = json.loads(fetch_bytes(url, timeout=30).decode("utf-8"))
        verses: dict[str, str] = {}
        for item in payload.get("chapter", {}).get("content", []):
            if item.get("type") == "verse":
                vnum = str(item.get("number"))
                txt = extract_helloao_verse_text(item.get("content", []))
                if txt:
                    verses[vnum] = txt
        return book_code, str(ch), verses

    with ThreadPoolExecutor(max_workers=16) as pool:
        futures = [pool.submit(fetch_chapter, b, s, c) for b, s, c in tasks]
        for fut in as_completed(futures):
            book_code, ch_str, verses = fut.result()
            result[book_code][ch_str] = verses

    return result


def discover_helloao_id(candidates: list[str], language: str, keyword: str) -> str | None:
    try:
        raw = fetch_bytes("https://bible.helloao.org/api/available_translations.json", timeout=25)
        data = json.loads(raw.decode("utf-8"))
        translations = data.get("translations", [])
        by_id = {t.get("id"): t for t in translations if t.get("id")}
        for cand in candidates:
            if cand in by_id:
                return cand
        for t in translations:
            if t.get("language") == language and keyword.lower() in (t.get("name", "") + t.get("englishName", "")).lower():
                return t["id"]
    except Exception:
        return None
    return None


def fetch_irv_telugu(books_meta: list[dict[str, Any]]) -> dict[str, dict[str, dict[str, str]]]:
    # Primary: eBible.org official IRV Telugu USFM archive (1 zip download)
    for url, cache in (
        ("https://ebible.org/Scriptures/telirv_usfm.zip", "telirv_usfm.zip"),
        ("https://git.door43.org/Door43-Catalog/te_irv/archive/master.zip", "te_irv_door43.zip"),
    ):
        try:
            print(f"Fetching IRV Telugu from {url} ...")
            data = fetch_from_usfm_zip(url, cache, books_meta)
            if len(data) == 66:
                return data
            print(f"  Got {len(data)}/66 books from {url}, trying fallback...")
        except Exception as exc:
            print(f"  Failed {url}: {exc}")

    # Fallback: Free Use Bible API (bible.helloao.org)
    tid = discover_helloao_id(["tel_irv", "telirv", "te_irv"], "tel", "Indian Revised")
    if tid:
        print(f"Fetching IRV Telugu from bible.helloao.org ({tid}) ...")
        return fetch_helloao_translation(tid, books_meta)

    raise RuntimeError("Unable to download 66-book IRV Telugu dataset from any configured open source.")


def fetch_english_kjv(books_meta: list[dict[str, Any]]) -> dict[str, dict[str, dict[str, str]]]:
    # Primary: eBible.org KJV USFM zip
    try:
        url = "https://ebible.org/Scriptures/eng-kjv_usfm.zip"
        print(f"Fetching English KJV from {url} ...")
        data = fetch_from_usfm_zip(url, "eng_kjv_usfm.zip", books_meta)
        if len(data) == 66:
            return data
    except Exception as exc:
        print(f"  Failed eBible KJV zip: {exc}")

    # Fallback 1: scrollmapper/bible_databases KJV.json
    try:
        url = "https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJV.json"
        print(f"Fetching English KJV from {url} ...")
        raw = json.loads(fetch_bytes(url, cache_name="scrollmapper_kjv.json", timeout=45).decode("utf-8"))
        # Supports nested {"books": [{"chapters": [{"chapter": 1, "verses": [{"verse": 1, "text": ...}]}]}]}
        # OR flat {"books": [...], "verses": [{"book_id": 1, "chapter": 1, "verse": 1, "text": ...}]}
        if isinstance(raw, dict) and isinstance(raw.get("verses"), list):
            result: dict[str, dict[str, dict[str, str]]] = {m["code"]: {} for m in books_meta}
            by_order = {m["order"]: m["code"] for m in books_meta}
            for row in raw["verses"]:
                code = by_order.get(int(row["book_id"]))
                if code:
                    result[code].setdefault(str(row["chapter"]), {})[str(row["verse"])] = nfc(str(row.get("text", "")))
            if all(result[m["code"]] for m in books_meta):
                return result

        books_list = raw.get("books", raw if isinstance(raw, list) else [])
        if len(books_list) == 66:
            result = {}
            for idx, meta in enumerate(books_meta):
                src_book = books_list[idx]
                chapters_out: dict[str, dict[str, str]] = {}
                for ch_obj in src_book.get("chapters", []):
                    ch_num = str(ch_obj.get("chapter"))
                    v_map: dict[str, str] = {}
                    for v_obj in ch_obj.get("verses", []):
                        v_map[str(v_obj.get("verse"))] = nfc(str(v_obj.get("text", "")))
                    chapters_out[ch_num] = v_map
                result[meta["code"]] = chapters_out
            return result
    except Exception as exc:
        print(f"  Failed scrollmapper KJV.json: {exc}")

    # Fallback 2: bible.helloao.org
    tid = discover_helloao_id(["eng_kjv", "ENGKJV"], "eng", "King James")
    if tid:
        print(f"Fetching English KJV from bible.helloao.org ({tid}) ...")
        return fetch_helloao_translation(tid, books_meta)

    raise RuntimeError("Unable to download 66-book English KJV dataset from any configured open source.")


def write_split_books(
    books_meta: list[dict[str, Any]],
    dataset: dict[str, dict[str, dict[str, str]]],
    out_dir: Path,
    translation: str,
    license_name: str,
    attribution: str,
) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    for meta in books_meta:
        code = meta["code"]
        chapters = dataset.get(code, {})
        if not chapters:
            raise RuntimeError(f"Empty chapters for {code} in {translation}")
        payload = {
            "code": code,
            "translation": translation,
            "license": license_name,
            "attribution": attribution,
            "chapters": chapters,
        }
        (out_dir / f"{code}.json").write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )


def build_curated_verses(
    books_meta: list[dict[str, Any]],
    te_data: dict[str, dict[str, dict[str, str]]],
    en_data: dict[str, dict[str, dict[str, str]]],
) -> list[dict[str, Any]]:
    meta_by_code = {m["code"]: m for m in books_meta}
    curated: list[dict[str, Any]] = []

    for cid, template_id, label_te, label_en, book_code, ch, v_start, v_end in CURATED_SPECS:
        meta = meta_by_code[book_code]
        ch_str = str(ch)
        te_ch = te_data[book_code].get(ch_str, {})
        en_ch = en_data[book_code].get(ch_str, {})

        te_parts: list[str] = []
        en_parts: list[str] = []
        for v in range(v_start, v_end + 1):
            v_str = str(v)
            if v_str not in te_ch or not te_ch[v_str]:
                raise RuntimeError(f"Missing Telugu verse {book_code} {ch}:{v_str} for curated preset {cid}")
            if v_str not in en_ch or not en_ch[v_str]:
                raise RuntimeError(f"Missing English verse {book_code} {ch}:{v_str} for curated preset {cid}")
            te_parts.append(te_ch[v_str])
            en_parts.append(en_ch[v_str])

        verse_range = f"{v_start}-{v_end}" if v_end > v_start else f"{v_start}"
        curated.append({
            "id": cid,
            "templateId": template_id,
            "labelTe": nfc(label_te),
            "labelEn": label_en,
            "selection": {
                "referenceTe": nfc(f"{meta['nameTe']} {ch}:{verse_range}"),
                "referenceEn": f"{meta['nameEn']} {ch}:{verse_range}",
                "textTe": nfc(" ".join(te_parts)),
                "textEn": nfc(" ".join(en_parts)),
                "source": "irv-te",
                "bookCode": book_code,
                "chapter": ch,
                "verseRange": verse_range,
            },
        })

    return curated


def main() -> None:
    if not BOOKS_META_PATH.exists():
        raise RuntimeError(f"Missing {BOOKS_META_PATH}")
    books_meta: list[dict[str, Any]] = json.loads(BOOKS_META_PATH.read_text(encoding="utf-8"))
    if len(books_meta) != 66:
        raise RuntimeError(f"Expected 66 books in books.json, found {len(books_meta)}")

    te_data = fetch_irv_telugu(books_meta)
    en_data = fetch_english_kjv(books_meta)

    write_split_books(
        books_meta,
        te_data,
        IRV_TE_DIR,
        IRV_TE_TRANSLATION,
        IRV_TE_LICENSE,
        IRV_TE_ATTRIBUTION,
    )
    write_split_books(
        books_meta,
        en_data,
        EN_KJV_DIR,
        EN_KJV_TRANSLATION,
        EN_KJV_LICENSE,
        EN_KJV_ATTRIBUTION,
    )

    curated = build_curated_verses(books_meta, te_data, en_data)
    (PUBLIC_BIBLE_DIR / "curated-verses.json").write_text(
        json.dumps(curated, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(
        f"Built 66 IRV Telugu books, 66 English KJV books, and {len(curated)} curated verses."
    )


if __name__ == "__main__":
    main()
