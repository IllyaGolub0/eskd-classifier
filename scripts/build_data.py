#!/usr/bin/env python3
"""
Deterministic ESKD Classifier Data Extraction & Build Pipeline.
Source: Классификатор ЕСКД.chm (extracted raw files).
Guarantees:
  - Dual-parser cross-verification (Python parser == Node.js JS VM execution)
  - 0 duplicate codes, 0 orphan hierarchy nodes
  - 100% transparent audit log for all source-CHM OCR/typo normalizations
  - 1:1 image path verification against disk
"""

import argparse
import collections
import glob
import hashlib
import html
import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

PROJECT_DIR = str(Path(__file__).resolve().parent.parent)
CHM_FILE = os.environ.get("ESKD_CHM_FILE", os.path.join(PROJECT_DIR, "Классификатор ЕСКД.chm"))
RAW_DIR = os.environ.get("ESKD_RAW_DIR", os.path.join(PROJECT_DIR, "raw_chm"))
DATA_DIR = os.path.join(PROJECT_DIR, "public", "data")
CLASSES_DIR = os.path.join(DATA_DIR, "classes")
MEDIA_DIR = os.path.join(PROJECT_DIR, "public", "media")

# Logical domain categories for intuitive UI grouping (does NOT modify any ESKD codes or official names)
CLASS_GROUPS = {
    "instruments": {
        "id": "instruments",
        "title": "Прилади, вимірювання, електроніка та зв'язок",
        "classes": ["20", "40", "41", "42", "43", "46", "94"],
    },
    "details": {
        "id": "details",
        "title": "Деталі (класи 71–76 з ескізами)",
        "classes": ["71", "72", "73", "74", "75", "76"],
    },
    "electrical": {
        "id": "electrical",
        "title": "Електротехніка та енергетика",
        "classes": ["52", "56", "62", "64", "65", "67", "68"],
    },
    "mechanical": {
        "id": "mechanical",
        "title": "Загальномашинобудівні вузли, оснастка, арматура",
        "classes": ["28", "29", "30", "31", "38", "49"],
    },
    "transport": {
        "id": "transport",
        "title": "Транспорт та підйомно-транспортне обладнання",
        "classes": ["36", "45", "48", "66"],
    },
    "industrial": {
        "id": "industrial",
        "title": "Промислове та технологічне обладнання",
        "classes": ["04", "06", "10", "16", "27", "44", "47", "61", "63", "69", "70", "80"],
    },
    "general": {
        "id": "general",
        "title": "Тара, меблі, вироби побутового призначення",
        "classes": ["32", "33"],
    },
}


def read_cp1251(path: str) -> str:
    with open(path, "rb") as f:
        return f.read().decode("cp1251")


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def decode_text(s: str) -> str:
    # Unescape HTML entities like &#179; -> ³, &middot; -> ·, &nbsp; -> space
    s = html.unescape(s)
    s = s.replace("\xa0", " ")
    s = re.sub(r"\s+", " ", s).strip()
    return s


def parse_script_python(filepath: str):
    """Independent Parser B: direct Python line parser on cp1251 source."""
    txt = read_cp1251(filepath)
    rows = []
    for line_no, line in enumerate(txt.splitlines(), 1):
        s = line.strip()
        if not s or s in ("var bs = [", "];", "[") or s.startswith("//") or s.startswith("if ("):
            continue
        m = re.match(r"^\[(['\"])(.*?)\1\s*,\s*(['\"])(.*)\3\s*\],?$", s)
        if not m:
            raise ValueError(f"Unparsed line in {filepath}:{line_no}: {s!r}")
        rows.append((m.group(2), m.group(4), line_no))
    return rows


def parse_all_scripts_node(script_paths):
    """Independent Parser A: Node.js VM execution of actual JS `var bs = [...]`."""
    node_code = r"""
const fs = require('fs');
const vm = require('vm');
const iconvDecode = (buf) => {
  const decoder = new TextDecoder('windows-1251');
  return decoder.decode(buf);
};
const paths = JSON.parse(process.argv[1]);
const out = {};
for (const p of paths) {
  const raw = iconvDecode(fs.readFileSync(p));
  const sandbox = { location: { pathname: 'verify' }, getID00: () => {} };
  vm.createContext(sandbox);
  vm.runInContext(raw, sandbox);
  if (!Array.isArray(sandbox.bs)) {
    throw new Error('bs is not array in ' + p);
  }
  out[p] = sandbox.bs;
}
process.stdout.write(JSON.stringify(out));
"""
    res = subprocess.run(
        ["node", "-e", node_code, json.dumps(script_paths)],
        capture_output=True,
        check=True,
    )
    return json.loads(res.stdout.decode("utf-8"))


def normalize_class_rows(cls_code: str, filename: str, raw_rows, audit_fixes: list):
    """
    Applies strictly documented source-CHM typo/OCR-wrap cleanups.
    Every single modification is appended to audit_fixes with exact line numbers.
    """
    # Convert to mutable list of dicts: {rawCode, cleanCode, desc, line}
    items = []
    for raw_code, raw_desc, line_no in raw_rows:
        items.append({
            "rawCode": raw_code,
            "cleanCode": raw_code.replace(".", ""),
            "desc": decode_text(raw_desc),
            "line": line_no,
        })

    # === Audited CHM source cleanups (exact file + line verification) ===
    if cls_code == "30":
        # 1. Remove stray duplicate line 2779 ['307536', 'Свыше 50 м³'] directly after line 2778 ['307536', 'Свыше 50 до 1000 м³ включ.']
        new_items = []
        for it in items:
            if it["cleanCode"] == "307536" and it["line"] == 2779 and it["desc"] == "Свыше 50 м³":
                audit_fixes.append({
                    "class": "30",
                    "file": filename,
                    "line": it["line"],
                    "code": "307536",
                    "type": "duplicate_removed",
                    "before": f"['307536', '{it['desc']}'] (дубль після рядка 2778)",
                    "after": "Видалено помилковий рядок-дубль; залишено 'Свыше 50 до 1000 м³ включ.' (ідентично сусіднім 307516, 307526, 307546, 307556, 307566)",
                })
                continue
            new_items.append(it)
        items = new_items

        # 2. Restore missing subgroup header 30458. ("Пружины" confirmed in abc30_den.html -> 304580)
        idx_304581 = next(i for i, x in enumerate(items) if x["cleanCode"] == "304581")
        items.insert(idx_304581, {
            "rawCode": "30458.",
            "cleanCode": "30458",
            "desc": "Пружины",
            "line": 0,
            "note": "Заголовок підгрупи 30458. був пропущений у script30_den.js та відновлений за Алфавітно-предметним покажчиком (abc30_den.html: Пружины → 304580)",
        })
        audit_fixes.append({
            "class": "30",
            "file": filename,
            "line": 1968,
            "code": "30458.",
            "type": "missing_parent_restored",
            "before": "Підгрупа 30458. відсутня перед кодами 304581–304588",
            "after": "Додано заголовок 30458. 'Пружины' (підтверджено в abc30_den.html: Пружины → 304580)",
        })

        # 3. Restore missing subgroup header 30754. before 307541..307549
        idx_307541 = next(i for i, x in enumerate(items) if x["cleanCode"] == "307541")
        items.insert(idx_307541, {
            "rawCode": "30754.",
            "cleanCode": "30754",
            "desc": "Торообразные с перегородками вместимостью (заголовок пропущено у вихідному CHM)",
            "line": 0,
            "note": "У вихідному script30_den.js пропущено рядок підгрупи 30754. між 30753. (Торообразные без перегородок) та 30755. (Бочкообразные без перегородок)",
        })
        audit_fixes.append({
            "class": "30",
            "file": filename,
            "line": 2783,
            "code": "30754.",
            "type": "missing_parent_restored",
            "before": "Підгрупа 30754. відсутня перед кодами 307541–307549",
            "after": "Додано вузол 30754. із прозорою позначкою пропуску в CHM для збереження ієрархії 307541–307549",
        })

    elif cls_code == "33":
        # Fix CHM typo on lines 2562-2563 under 33774. ('Украшения нагрудные'): 337641/337642 -> 337741/337742
        for it in items:
            if it["line"] == 2562 and it["cleanCode"] == "337641" and it["desc"] == "Броши":
                audit_fixes.append({
                    "class": "33",
                    "file": filename,
                    "line": 2562,
                    "code": "337741",
                    "affectedRawCode": "337641",
                    "type": "typo_code_fixed",
                    "before": "['337641', 'Броши'] під підгрупою 33774. 'Украшения нагрудные' (конфлікт із 337641 'Браслеты')",
                    "after": "Виправлено друкарську помилку CHM на '337741' (відповідає батьківській підгрупі 33774.)",
                })
                it["rawCode"] = "337741"
                it["cleanCode"] = "337741"
                it["note"] = "У вихідному CHM (script33_den.js, рядок 2562) містилась друкарська помилка '337641' під підгрупою 33774.; виправлено на 337741"
            elif it["line"] == 2563 and it["cleanCode"] == "337642" and it["desc"] == "Броши-заколки":
                audit_fixes.append({
                    "class": "33",
                    "file": filename,
                    "line": 2563,
                    "code": "337742",
                    "affectedRawCode": "337642",
                    "type": "typo_code_fixed",
                    "before": "['337642', 'Броши-заколки'] під підгрупою 33774. 'Украшения нагрудные' (конфлікт із 337642 'Диадемы, ободки, обручи')",
                    "after": "Виправлено друкарську помилку CHM на '337742' (відповідає батьківській підгрупі 33774.)",
                })
                it["rawCode"] = "337742"
                it["cleanCode"] = "337742"
                it["note"] = "У вихідному CHM (script33_den.js, рядок 2563) містилась друкарська помилка '337642' під підгрупою 33774.; виправлено на 337742"

    elif cls_code == "48":
        # Merge 3 OCR line-wrap continuations that duplicated parent codes
        merges = {
            ("4814", 553, "Кантования"): (463, ", кантования"),
            ("484554", 990, "Сборочных единиц или деталей"): (988, " сборочных единиц или деталей"),
            ("48414", 1115, "Частей изделий"): (1093, " частей изделий"),
        }
        to_remove_lines = set()
        for (cc, cont_line, cont_text), (orig_line, suffix) in merges.items():
            cont_item = next(x for x in items if x["cleanCode"] == cc and x["line"] == cont_line and x["desc"] == cont_text)
            orig_item = next(x for x in items if x["cleanCode"] == cc and x["line"] == orig_line)
            before_orig = orig_item["desc"]
            orig_item["desc"] = before_orig + suffix
            to_remove_lines.add(cont_line)
            audit_fixes.append({
                "class": "48",
                "file": filename,
                "line": cont_line,
                "code": orig_item["rawCode"],
                "type": "wrapped_line_merged",
                "before": f"Рядок {orig_line}: '{before_orig}' + окремий дубль рядок {cont_line}: '{cont_text}'",
                "after": f"Об'єднано перенесене речення: '{orig_item['desc']}'",
            })
        items = [x for x in items if x["line"] not in to_remove_lines]

    elif cls_code == "68":
        # Remove exact identical consecutive duplicate line 1390 ['685249', 'Группы щеточные']
        new_items = []
        for it in items:
            if it["cleanCode"] == "685249" and it["line"] == 1390 and it["desc"] == "Группы щеточные":
                audit_fixes.append({
                    "class": "68",
                    "file": filename,
                    "line": 1390,
                    "code": "685249",
                    "type": "exact_duplicate_removed",
                    "before": "Ідентичний рядок ['685249', 'Группы щеточные'] повторювався двічі (рядки 1389 і 1390)",
                    "after": "Залишено один екземпляр коду 685249",
                })
                continue
            new_items.append(it)
        items = new_items

    elif cls_code == "72":
        # Line 763 ['72259.', 'Колеса червячные в сочетании с червяком'] was placed after 722591..722593 -> sort cleanly
        idx_72259 = next(i for i, x in enumerate(items) if x["cleanCode"] == "72259")
        idx_722591 = next(i for i, x in enumerate(items) if x["cleanCode"] == "722591")
        if idx_72259 > idx_722591:
            node = items.pop(idx_72259)
            items.insert(idx_722591, node)
            audit_fixes.append({
                "class": "72",
                "file": filename,
                "line": node["line"],
                "code": "72259.",
                "type": "parent_reordered",
                "before": "Підгрупа 72259. стояла на рядку 763 після власних видів 722591–722593",
                "after": "Переміщено підгрупу 72259. безпосередньо перед 722591–722593",
            })

    elif cls_code == "75":
        # Line 318 ['75046.', 'Защитные'] sits immediately after 750450..750459 (matches 7545.. 'Защитные', no 7546.. exists)
        idx_75046 = next(i for i, x in enumerate(items) if x["cleanCode"] == "75046" and x["line"] == 318)
        idx_750450 = next(i for i, x in enumerate(items) if x["cleanCode"] == "750450")
        node = items.pop(idx_75046)
        node["rawCode"] = "75045."
        node["cleanCode"] = "75045"
        node["note"] = "У вихідному CHM (script75_den.js, рядок 318) містилась друкарська помилка '75046.' після 750450–750459 (відповідає 7545.. 'Защитные'); виправлено на 75045."
        items.insert(idx_750450, node)
        audit_fixes.append({
            "class": "75",
            "file": filename,
            "line": 318,
            "code": "75045.",
            "type": "typo_code_fixed",
            "before": "['75046.', 'Защитные'] стояв після кодів 750450–750459 (при тому що 'Защитные' — це група 7545.., а 7546.. не існує)",
            "after": "Виправлено код підгрупи на '75045.' та розміщено перед 750450–750459",
        })

    # Sort deterministically by cleanCode (prefix order: '71' < '710' < '7100' < '71000' < '710000')
    items.sort(key=lambda x: x["cleanCode"])
    return items


def parse_abc_files(all_codes_map: dict):
    """Parse all 38 abc*_den.html files and resolve each code strictly."""
    abcs = sorted(glob.glob(os.path.join(RAW_DIR, "abc*_den.html")))
    abc_entries = []
    code_to_terms = collections.defaultdict(list)
    stats = collections.Counter()

    for ap in abcs:
        bn = os.path.basename(ap)
        # Extract class label: abc04_den.html -> '04', abc71_76_den.html -> '71-76'
        m_cls = re.match(r"abc(.+)_den\.html", bn)
        source_cls = m_cls.group(1).replace("_", "-") if m_cls else ""
        txt = read_cp1251(ap)
        # Cut off glossary section in abc71_76_den.html
        g_idx = txt.find("ТЕРМИНЫ И ТОЛКОВАНИЯ")
        if g_idx != -1:
            txt = txt[:g_idx]

        rows = re.findall(r"<tr>\s*<td>(.*?)</td>\s*<td>(.*?)</td>\s*</tr>", txt, re.S)
        for term_html, codes_html in rows:
            if "<h3" in term_html or "Классы Классификатора" in term_html or "Алфавитно" in term_html:
                continue
            raw_codes = re.findall(r'getID12\(this\)["\']>([^<]+)</font>', codes_html, re.I)
            if not raw_codes:
                continue
            term = decode_text(re.sub(r"<[^>]+>", "", term_html))
            if not term:
                continue

            refs = []
            seen_ref_codes = set()
            for rc in raw_codes:
                rc_clean = rc.strip().replace(".", "").replace(" ", "")
                if not rc_clean or rc_clean in seen_ref_codes:
                    continue
                seen_ref_codes.add(rc_clean)

                if rc_clean in all_codes_map:
                    resolved = rc_clean
                    match_type = "exact"
                else:
                    # Walk up ancestors; distinguish standard trailing-zero group wildcard from non-zero fallback
                    cur = rc_clean
                    while len(cur) > 2 and cur not in all_codes_map:
                        cur = cur[:-1]
                    if cur in all_codes_map:
                        trimmed = rc_clean[len(cur):]
                        resolved = cur
                        match_type = "group_wildcard" if set(trimmed) <= {"0"} else "ancestor_fallback"
                    else:
                        resolved = None
                        match_type = "not_in_db"

                stats[match_type] += 1
                refs.append({
                    "raw": rc_clean,
                    "target": resolved,
                    "match": match_type,
                })
                if resolved and term not in code_to_terms[resolved]:
                    code_to_terms[resolved].append(term)

            if refs:
                # Determine classes referenced
                ref_classes = sorted({r["target"][:2] for r in refs if r["target"]} or {source_cls[:2]})
                abc_entries.append({
                    "term": term,
                    "letter": term[0].upper(),
                    "sourceClass": source_cls,
                    "classes": ref_classes,
                    "refs": refs,
                })

    return abc_entries, code_to_terms, dict(stats)


def parse_glossary():
    """Parse all 105 geometric terms & definitions from abc71_76_den.html + img/*.png."""
    txt = read_cp1251(os.path.join(RAW_DIR, "abc71_76_den.html"))
    idx = txt.find("ТЕРМИНЫ И ТОЛКОВАНИЯ")
    if idx == -1:
        raise RuntimeError("Glossary section not found in abc71_76_den.html")
    tail = txt[idx:]
    rows = re.findall(r"<tr>(.*?)</tr>", tail, re.S)
    glossary = []
    for r in rows:
        if ">Термин<" in r:
            continue
        tds = re.findall(r"<td[^>]*>(.*?)</td>", r, re.S)
        if len(tds) < 2:
            continue
        term_raw = decode_text(re.sub(r"<[^>]+>", "", tds[0]))
        def_raw = decode_text(re.sub(r"<[^>]+>", "", tds[1]))
        m_num = re.match(r"^(\d+)\.\s*(.*)$", term_raw)
        num = int(m_num.group(1)) if m_num else len(glossary) + 1
        title = m_num.group(2) if m_num else term_raw
        img_m = re.search(r'src\s*=\s*["\']?\s*(img/\d+\.png)', r, re.I)
        img_path = None
        if img_m:
            rel = img_m.group(1).lower()
            if not os.path.isfile(os.path.join(RAW_DIR, rel)):
                raise FileNotFoundError(f"Missing glossary image: {rel}")
            img_path = "media/" + rel
        glossary.append({
            "num": num,
            "term": title,
            "definition": def_raw,
            "image": img_path,
        })
    return glossary


def clean_doc_html(raw_html: str, is_pz: bool = False):
    """Extract clean body content + TOC headings from vv.html or pz.html."""
    # Find start of actual content after script_den.js
    m_start = re.search(r"<h3[^>]*>", raw_html, re.I)
    if not m_start:
        raise RuntimeError("Could not find <h3> start in doc HTML")
    body = raw_html[m_start.start():]
    # Remove trailing table/body/html wrappers and scroll-to-top div
    body = re.sub(r"<div[^>]*title=[\"']начало страницы[\"'][^>]*>.*?</div>", "", body, flags=re.S | re.I)
    body = re.sub(r"</td\s*>\s*</tr\s*>\s*</table\s*>\s*</body\s*>\s*</html\s*>\s*$", "", body, flags=re.S | re.I)
    body = re.sub(r"</td\s*>\s*</table\s*>\s*</body\s*>\s*</html\s*>\s*$", "", body, flags=re.S | re.I)
    body = re.sub(r"</body\s*>\s*</html\s*>\s*$", "", body, flags=re.S | re.I)
    # Remove inline MS Word styles & legacy bgcolor/font/onclick attributes
    body = re.sub(r"\s+class=[\"']?Mso[^\"'\s>]*[\"']?", "", body, flags=re.I)
    body = re.sub(r"\s+class=[\"']?сссс[\"']?", "", body, flags=re.I)
    body = re.sub(r"<script[^>]*>.*?</script>", "", body, flags=re.S | re.I)
    body = re.sub(r"<style[^>]*>.*?</style>", "", body, flags=re.S | re.I)
    # Rewrite pz/ images to media/pz/
    if is_pz:
        body = re.sub(r'src\s*=\s*["\']\s*pz/([^"\']+)["\']', r'src="media/pz/\1" loading="lazy" class="doc-img"', body, flags=re.I)
        # Remove original CHM internal TOC table links that use raw anchors, we'll build clean TOC
        # Keep anchor ids on headings!
    # Clean legacy onclick/font tags for code links if any
    body = re.sub(
        r'<font[^>]*onclick=["\']getID12\(this\)["\'][^>]*>(\d+)</font>',
        r'<button type="button" class="doc-code-link" data-code="\1">\1</button>',
        body,
        flags=re.I,
    )
    # Remove MS Word <o:p> tags
    body = re.sub(r"</?o:p[^>]*>", "", body, flags=re.I)
    # Strip inline style="mso-..." noise while keeping alignment if simple
    body = re.sub(r'\s+style="[^"]*mso-[^"]*"', "", body, flags=re.I)

    # Inject clean ids on h3/h4 headings and collect TOC
    toc = []
    heading_idx = 0

    def repl_heading(m):
        nonlocal heading_idx
        tag = m.group(1).lower()
        attrs = m.group(2)
        inner = m.group(3)
        text = decode_text(re.sub(r"<[^>]+>", " ", inner))
        if not text or "содержание" in text.lower():
            return m.group(0)
        heading_idx += 1
        hid = f"sec-{heading_idx}"
        # preserve existing id if present
        id_m = re.search(r'id=["\']([^"\']+)["\']', attrs, re.I)
        if id_m:
            hid = id_m.group(1)
        else:
            attrs = f'{attrs} id="{hid}"'
        toc.append({"id": hid, "level": int(tag[1]), "title": text})
        return f"<{tag}{attrs}>{inner}</{tag}>"

    body = re.sub(r"<(h[2-4])([^>]*)>(.*?)</\1>", repl_heading, body, flags=re.S | re.I)
    return {"html": body.strip(), "toc": toc}


def main():
    global CHM_FILE, RAW_DIR
    parser = argparse.ArgumentParser(description="Build verified ESKD classifier JSON datasets from decompiled CHM.")
    parser.add_argument("--raw-dir", default=RAW_DIR, help="Directory with decompiled CHM files")
    parser.add_argument("--chm", default=CHM_FILE, help="Original .chm file path (for SHA-256 provenance)")
    args = parser.parse_args()
    RAW_DIR = args.raw_dir
    CHM_FILE = args.chm

    if not os.path.isdir(RAW_DIR):
        raise SystemExit(f"Raw CHM directory not found: {RAW_DIR}. Extract the CHM archive first and pass --raw-dir.")

    os.makedirs(CLASSES_DIR, exist_ok=True)

    # 1. Discover all 44 scriptXX_den.js files
    script_paths = sorted(
        p for p in glob.glob(os.path.join(RAW_DIR, "script*_den.js"))
        if os.path.basename(p) != "script_den.js"
    )
    print(f"[1/6] Dual-parsing {len(script_paths)} script files (Python + Node.js VM)...")
    node_parsed = parse_all_scripts_node(script_paths)

    # Get official class titles from class_den.html (for nice subtitle/metadata comparison)
    cls_html = read_cp1251(os.path.join(RAW_DIR, "class_den.html"))
    chm_class_titles = {}
    for num, title in re.findall(r"location\.href='class\d+_den\.html'.*?<td[^>]*>(\d+)</td><td>(.*?)</td>", cls_html, re.S):
        chm_class_titles[num] = decode_text(title)

    # Scan available PNG drawings in 71..76
    available_images = {}
    for img_cls in ("71", "72", "73", "74", "75", "76"):
        d = os.path.join(RAW_DIR, img_cls)
        for fn in os.listdir(d):
            if fn.lower().endswith(".png"):
                stem = os.path.splitext(fn)[0]
                available_images[stem] = f"media/{img_cls}/{fn}"

    audit_fixes = []
    all_classes_data = {}
    all_codes_map = {}  # cleanCode -> full item dict
    total_raw_rows = 0

    for sp in script_paths:
        bn = os.path.basename(sp)
        cls_code = bn[6:8]
        py_rows = parse_script_python(sp)
        js_rows = node_parsed[sp]

        # STRICT DUAL-PARSER ASSERTION
        assert len(py_rows) == len(js_rows), f"Row count mismatch in {bn}: py={len(py_rows)} vs js={len(js_rows)}"
        for i, ((pc, pd, _), (jc, jd)) in enumerate(zip(py_rows, js_rows)):
            assert pc == jc and pd == jd, f"Mismatch at {bn}[{i}]: py=({pc!r},{pd!r}) vs js=({jc!r},{jd!r})"

        total_raw_rows += len(py_rows)
        norm_items = normalize_class_rows(cls_code, bn, py_rows, audit_fixes)

        # Strict uniqueness & parent-existence check inside class
        seen_in_class = set()
        for it in norm_items:
            cc = it["cleanCode"]
            assert cc not in seen_in_class, f"DUPLICATE CODE STILL PRESENT: {cc} in {bn}"
            assert cc not in all_codes_map, f"GLOBAL DUPLICATE CODE: {cc} in {bn}"
            seen_in_class.add(cc)
            if len(cc) > 2:
                parent = cc[:-1]
                assert parent in seen_in_class, f"ORPHAN NODE: {cc} missing parent {parent} in {bn}"

            # Attach verified image path if exists
            if cc in available_images:
                it["img"] = available_images[cc]

            it["cls"] = cls_code
            it["file"] = bn
            all_codes_map[cc] = it

        all_classes_data[cls_code] = norm_items

    print(f"    OK! Dual-parser 100% matched across {total_raw_rows:,} raw rows.")
    print(f"    Normalized unique verified entries: {len(all_codes_map):,} (0 duplicates, 0 orphans).")
    print(f"    Audited source-CHM cleanups logged: {len(audit_fixes)}.")

    # 2. Parse ABC files
    print("[2/6] Parsing 38 Alphabetical-Subject Index (АПУ) files...")
    abc_entries, code_to_terms, abc_stats = parse_abc_files(all_codes_map)
    print(f"    OK! {len(abc_entries):,} ABC terms parsed. Resolution stats: {abc_stats}")

    # Attach ABC terms back to class nodes & build per-class files + search index
    print("[3/6] Writing per-class JSON files & global search index...")
    classes_meta = []
    search_index = []  # compact tuples: [cleanCode, rawCode, desc, pathText, abcTermsJoined, hasImg(0|1)]
    level_counts = collections.Counter()

    # Track child counts for each code
    child_counts = collections.Counter()
    for cc in all_codes_map:
        if len(cc) > 2:
            child_counts[cc[:-1]] += 1

    for cls_code in sorted(all_classes_data.keys()):
        items = all_classes_data[cls_code]
        root_title = chm_class_titles.get(cls_code) or items[0]["desc"]
        img_count = sum(1 for it in items if "img" in it)
        leaf_count = sum(1 for it in items if len(it["cleanCode"]) == 6)

        # Map inside class for path building
        cls_map = {it["cleanCode"]: it for it in items}

        serialized_items = []
        for it in items:
            cc = it["cleanCode"]
            L = len(cc)
            level_counts[L] += 1
            terms = code_to_terms.get(cc, [])

            # Build ancestor path descriptions (excluding self)
            anc_descs = []
            for plen in range(2, L):
                anc = cls_map[cc[:plen]]
                anc_descs.append(anc["desc"])

            rec = {
                "c": cc,
                "r": it["rawCode"],
                "d": it["desc"],
                "l": it["line"],
                "ch": child_counts[cc],
            }
            if "img" in it:
                rec["i"] = it["img"]
            if terms:
                rec["t"] = terms
            if "note" in it:
                rec["n"] = it["note"]
            serialized_items.append(rec)

            # Search index entry: compact array (parent paths reconstructed in ~15ms client-side to keep payload ~7MB instead of 45MB!)
            # [cleanCode, desc, abcTermsJoined, hasImg(0/1), childCount]
            search_index.append([
                cc,
                it["desc"],
                " ; ".join(terms) if terms else "",
                1 if "img" in it else 0,
                child_counts[cc],
            ])

        cls_out = {
            "code": cls_code,
            "title": root_title,
            "file": f"script{cls_code}_den.js",
            "hasAbc": cls_code != "36",
            "note": "Клас 36 (script36_den.js) був присутній у CHM-архіві (відключений у старому меню, без АПУ), повністю перевірений та включений до бази." if cls_code == "36" else None,
            "stats": {
                "total": len(items),
                "leaves": leaf_count,
                "images": img_count,
            },
            "items": serialized_items,
        }
        with open(os.path.join(CLASSES_DIR, f"{cls_code}.json"), "w", encoding="utf-8") as f:
            json.dump(cls_out, f, ensure_ascii=False, separators=(",", ":"))

        classes_meta.append({
            "code": cls_code,
            "title": root_title,
            "file": f"script{cls_code}_den.js",
            "total": len(items),
            "leaves": leaf_count,
            "images": img_count,
            "hasAbc": cls_code != "36",
        })

    # Write search_index.json
    search_path = os.path.join(DATA_DIR, "search_index.json")
    with open(search_path, "w", encoding="utf-8") as f:
        json.dump(search_index, f, ensure_ascii=False, separators=(",", ":"))
    print(f"    OK! search_index.json written ({os.path.getsize(search_path)/1024/1024:.2f} MB, {len(search_index):,} rows).")

    # 3. Write abc.json
    abc_path = os.path.join(DATA_DIR, "abc.json")
    with open(abc_path, "w", encoding="utf-8") as f:
        json.dump(abc_entries, f, ensure_ascii=False, separators=(",", ":"))
    print(f"    OK! abc.json written ({os.path.getsize(abc_path)/1024/1024:.2f} MB, {len(abc_entries):,} terms).")

    # 4. Glossary
    print("[4/6] Parsing geometric glossary (105 terms + 96 images)...")
    glossary = parse_glossary()
    with open(os.path.join(DATA_DIR, "glossary.json"), "w", encoding="utf-8") as f:
        json.dump(glossary, f, ensure_ascii=False, separators=(",", ":"))
    print(f"    OK! glossary.json written ({len(glossary)} terms).")

    # 5. Docs (vv.html & pz.html)
    print("[5/6] Parsing Introduction (vv.html) & Illustrated Guide (pz.html)...")
    vv_doc = clean_doc_html(read_cp1251(os.path.join(RAW_DIR, "vv.html")), is_pz=False)
    pz_doc = clean_doc_html(read_cp1251(os.path.join(RAW_DIR, "pz.html")), is_pz=True)
    with open(os.path.join(DATA_DIR, "docs_vv.json"), "w", encoding="utf-8") as f:
        json.dump(vv_doc, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(DATA_DIR, "docs_pz.json"), "w", encoding="utf-8") as f:
        json.dump(pz_doc, f, ensure_ascii=False, separators=(",", ":"))
    print(f"    OK! vv TOC={len(vv_doc['toc'])} sections, pz TOC={len(pz_doc['toc'])} sections.")

    # 6. Meta & Audit Report
    print("[6/6] Computing source CHM SHA-256 & writing meta.json...")
    chm_sha = sha256_file(CHM_FILE) if os.path.isfile(CHM_FILE) else "N/A"
    # Verify all 44 classes belong to exactly one UI group
    grouped_set = set()
    for g in CLASS_GROUPS.values():
        grouped_set.update(g["classes"])
    assert grouped_set == set(all_classes_data.keys()), f"Group mismatch: {grouped_set ^ set(all_classes_data.keys())}"

    meta = {
        "sourceFile": os.path.basename(CHM_FILE),
        "sourceSha256": chm_sha,
        "dualParserVerified": True,
        "stats": {
            "classes": len(classes_meta),
            "rawRows": total_raw_rows,
            "uniqueCodes": len(all_codes_map),
            "duplicatesAfterClean": 0,
            "orphansAfterClean": 0,
            "byLevel": {str(k): v for k, v in sorted(level_counts.items())},
            "abcTerms": len(abc_entries),
            "abcResolution": abc_stats,
            "detailImages": sum(c["images"] for c in classes_meta),
            "glossaryTerms": len(glossary),
        },
        "groups": list(CLASS_GROUPS.values()),
        "classes": classes_meta,
        "auditFixes": audit_fixes,
    }
    with open(os.path.join(DATA_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print("ALL DATA BUILT SUCCESSFULLY!")


if __name__ == "__main__":
    main()
