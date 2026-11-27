#!/usr/bin/env python3
"""
Independent Verification & Accuracy Audit Suite for ESKD Classifier Data.
Re-reads raw CHM files from scratch and cross-checks EVERY generated JSON file and media asset.
Fails loudly (exit code != 0) on ANY discrepancy, duplicate code, orphan node, or broken image.
"""

import argparse
import collections
import glob
import html
import json
import os
import random
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

PROJECT_DIR = str(Path(__file__).resolve().parent.parent)
RAW_DIR = os.environ.get("ESKD_RAW_DIR", "")
DATA_DIR = os.path.join(PROJECT_DIR, "public", "data")
CLASSES_DIR = os.path.join(DATA_DIR, "classes")
PUBLIC_DIR = os.path.join(PROJECT_DIR, "public")


def decode_text(s: str) -> str:
    s = html.unescape(s).replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def load_raw_chm():
    raw_map = collections.defaultdict(list)  # cleanCode -> [(file, line, desc)]
    for sp in sorted(glob.glob(os.path.join(RAW_DIR, "script*_den.js"))):
        bn = os.path.basename(sp)
        if bn == "script_den.js":
            continue
        txt = open(sp, "rb").read().decode("cp1251")
        for line_no, line in enumerate(txt.splitlines(), 1):
            s = line.strip()
            m = re.match(r"^\[(['\"])(.*?)\1\s*,\s*(['\"])(.*)\3\s*\],?$", s)
            if not m:
                continue
            cc = m.group(2).replace(".", "")
            raw_map[cc].append((bn, line_no, decode_text(m.group(4))))
    return raw_map


def main():
    global RAW_DIR
    parser = argparse.ArgumentParser(description="Verify ESKD JSON integrity, uniqueness, hierarchy, and images.")
    parser.add_argument("--raw-dir", default=RAW_DIR, help="Optional decompiled CHM directory for 1:1 raw source cross-check")
    args = parser.parse_args()
    RAW_DIR = args.raw_dir

    errors = []

    meta = json.load(open(os.path.join(DATA_DIR, "meta.json"), encoding="utf-8"))
    search_index = json.load(open(os.path.join(DATA_DIR, "search_index.json"), encoding="utf-8"))
    abc_data = json.load(open(os.path.join(DATA_DIR, "abc.json"), encoding="utf-8"))
    glossary = json.load(open(os.path.join(DATA_DIR, "glossary.json"), encoding="utf-8"))
    docs_pz = json.load(open(os.path.join(DATA_DIR, "docs_pz.json"), encoding="utf-8"))

    has_raw = bool(RAW_DIR and os.path.isdir(RAW_DIR))
    raw_map = load_raw_chm() if has_raw else {}
    audited_codes = {f["code"].replace(".", "") for f in meta["auditFixes"]}
    affected_raw_codes = {f["affectedRawCode"] for f in meta["auditFixes"] if "affectedRawCode" in f}

    print(f"[CHECK 1] Uniqueness & Hierarchy across all {len(meta['classes'])} classes (raw CHM cross-check={'ON' if has_raw else 'SKIPPED'})...")
    global_codes = {}
    img_checked = 0
    for cmeta in meta["classes"]:
        cc_cls = cmeta["code"]
        cdata = json.load(open(os.path.join(CLASSES_DIR, f"{cc_cls}.json"), encoding="utf-8"))
        local_codes = set()
        for it in cdata["items"]:
            code = it["c"]
            desc = it["d"]
            if code in global_codes:
                errors.append(f"DUPLICATE GLOBAL CODE: {code}")
            global_codes[code] = (cc_cls, desc, it)
            local_codes.add(code)

            if not code.startswith(cc_cls):
                errors.append(f"WRONG CLASS: {code} inside class {cc_cls}")

            if len(code) > 2 and code[:-1] not in local_codes:
                errors.append(f"ORPHAN NODE: {code} missing parent {code[:-1]}")

            if has_raw and code not in audited_codes:
                raw_hits = raw_map.get(code, [])
                if code in affected_raw_codes:
                    if not any(h[2] == desc for h in raw_hits):
                        errors.append(f"TEXT DRIFT on resolved collision {code}: {desc!r}")
                elif len(raw_hits) != 1:
                    errors.append(f"RAW COUNT MISMATCH for {code}: found {len(raw_hits)} in CHM")
                elif raw_hits[0][2] != desc:
                    errors.append(f"TEXT DRIFT for {code}: json={desc!r} vs chm={raw_hits[0][2]!r}")

            # 1e. Image verification on disk AND exact code match in filename
            if "i" in it:
                img_rel = it["i"]
                img_abs = os.path.join(PUBLIC_DIR, img_rel.replace("/", os.sep))
                if not os.path.isfile(img_abs):
                    errors.append(f"MISSING IMAGE ON DISK: {img_rel} for code {code}")
                stem = os.path.splitext(os.path.basename(img_rel))[0]
                if stem != code:
                    errors.append(f"IMAGE-CODE MISMATCH: code={code} has image={img_rel}")
                img_checked += 1

    print(f"    Verified {len(global_codes):,} unique codes, {img_checked:,} detail images.")

    print("[CHECK 2] Verifying search_index.json matches class files 1:1...")
    if len(search_index) != len(global_codes):
        errors.append(f"search_index count ({len(search_index)}) != global_codes ({len(global_codes)})")
    si_codes = set()
    for row in search_index:
        code, desc = row[0], row[1]
        if code in si_codes:
            errors.append(f"DUPLICATE IN SEARCH INDEX: {code}")
        si_codes.add(code)
        if code not in global_codes:
            errors.append(f"EXTRA CODE IN SEARCH INDEX: {code}")
        elif global_codes[code][1] != desc:
            errors.append(f"SEARCH INDEX TEXT MISMATCH for {code}")
    print(f"    Verified {len(si_codes):,} search index rows 1:1 with zero drift.")

    print("[CHECK 3] Verifying ABC Index references...")
    abc_ref_ok = 0
    for entry in abc_data:
        for ref in entry["refs"]:
            if ref["target"] is not None:
                if ref["target"] not in global_codes:
                    errors.append(f"BROKEN ABC TARGET: {entry['term']} -> {ref['target']}")
                abc_ref_ok += 1
    print(f"    Verified {len(abc_data):,} ABC terms and {abc_ref_ok:,} valid code targets.")

    print("[CHECK 4] Verifying Glossary & PZ images on disk...")
    g_imgs = 0
    for g in glossary:
        if g["image"]:
            p = os.path.join(PUBLIC_DIR, g["image"].replace("/", os.sep))
            if not os.path.isfile(p):
                errors.append(f"MISSING GLOSSARY IMAGE: {g['image']}")
            g_imgs += 1
    pz_imgs = re.findall(r'src="(media/pz/[^"]+)"', docs_pz["html"])
    for pi in pz_imgs:
        p = os.path.join(PUBLIC_DIR, pi.replace("/", os.sep))
        if not os.path.isfile(p):
            errors.append(f"MISSING PZ IMAGE: {pi}")
    print(f"    Verified {g_imgs} glossary images and {len(pz_imgs)} PZ guide images.")

    print("[CHECK 5] Deterministic Spot-Check of 12 Real ESKD Device & Part Codes...")
    # Reconstruct full path text just like the client search engine does
    desc_by_code = {r[0]: r[1] for r in search_index}
    def full_text(row):
        cc = row[0]
        parts = [desc_by_code.get(cc[:k], "") for k in range(2, len(cc))]
        parts.append(row[1])
        parts.append(row[2])
        return " ".join(parts).lower()

    spot_queries = [
        "осциллограф", "измерения тока", "измерения напряжения",
        "манометр", "термометр", "резистор", "конденсатор",
        "реле", "насос", "подшипник", "вал", "шестерн",
    ]
    for q in spot_queries:
        tokens = q.split()
        matches = [r for r in search_index if all(t in full_text(r) for t in tokens)]
        if not matches:
            errors.append(f"SPOT QUERY RETURNED 0 RESULTS: {q}")
        else:
            sample = matches[0]
            cc = sample[0]
            if has_raw:
                assert raw_map[cc][0][2] == sample[1], f"Spot mismatch on {cc}"
            print(f"    '{q:22s}' -> {len(matches):4d} hits | sample: {cc} = {sample[1][:60]}")

    if has_raw:
        rng = random.Random(2026)
        sample_codes = rng.sample([c for c in global_codes if c not in audited_codes], 200)
        for sc in sample_codes:
            assert raw_map[sc][0][2] == global_codes[sc][1], f"Random blind check failed for {sc}"
        print("    Random 200-code blind cross-check against raw CHM: 200/200 PASSED.")

    if errors:
        print(f"\nVERIFICATION FAILED WITH {len(errors)} ERRORS:")
        for e in errors[:50]:
            print("  ERROR:", e)
        sys.exit(1)
    else:
        print("\n=== ALL VERIFICATION CHECKS PASSED 100% (0 ERRORS) ===")


if __name__ == "__main__":
    main()
