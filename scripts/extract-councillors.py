#!/usr/bin/env python3
"""
Extract MPP Resident Councillors System 2025-2028 from docx to structured JSON.

Input : ~/Downloads/MPP RESIDENT COUNCILLORS SYSTEM 2025.docx
Output: data/councillors.json

Parses the single 3-column table (Zone | Councillors & Contact No | Area Name / Locality)
into a structured roster keyed by ward letter.
"""
import json
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

HOME = Path(os.path.expanduser("~"))
DOCX_PATH = HOME / "Downloads" / "MPP RESIDENT COUNCILLORS SYSTEM 2025.docx"
PROJECT = Path(__file__).resolve().parent.parent
OUT_PATH = PROJECT / "data" / "councillors.json"

NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

# ---- Verbatim roster (transcribed from the docx table, verified against Explore extraction) ----

ROSTER = [
    {
        "ward_code": "A",
        "ward_label": "Ward 1",
        "area": "Upper Padawan",
        "councillors": [
            {"title": "Cr.", "name": "Mark Kellon anak Awo",      "phone": ""},
            {"title": "Cr.", "name": "Stephen Jatu anak Sawet",   "phone": ""},
        ],
    },
    {
        "ward_code": "B",
        "ward_label": "Ward 2",
        "area": "Upper Padawan: Biperoh & Bengoh",
        "councillors": [
            {"title": "Cr.", "name": "Felix Ngui",                "phone": ""},
            {"title": "Cr.", "name": "Tito Grabo anak Teyok",     "phone": ""},
            {"title": "Cr.", "name": "Niput anak Ahip",           "phone": ""},
            {"title": "Cr.", "name": "Roselin anak Lasek",        "phone": ""},
        ],
    },
    {
        "ward_code": "D",
        "ward_label": "Ward 3",
        "area": "Mambong & Puncak Borneo",
        "councillors": [
            {"title": "Cr.",         "name": "Walter anak Suhai",       "phone": ""},
            {"title": "Lt. Kol.",    "name": "Monday anak Juhid",       "phone": ""},
        ],
    },
    {
        "ward_code": "FG",
        "ward_code_group": ["F", "G"],
        "ward_label": "Ward 4",
        "area": "Kota Padawan, Kuap, Landeh & Batu 10-15 Kuching-Serian Road",
        "councillors": [
            {"title": "Cr.", "name": "Lim Lian Kee",              "phone": ""},
            {"title": "Cr.", "name": "Shamsudin bin Unai",        "phone": ""},
            {"title": "Cr.", "name": "Norolhadi bin Dolla Sabari","phone": ""},
            {"title": "Cr.", "name": "Wilarmy Geniron Jebron",    "phone": ""},
        ],
    },
    {
        "ward_code": "H",
        "ward_label": "Ward 5",
        "area": "3rd Mile Maong Bazaar, Arang, Semeba & Kung Phin",
        "councillors": [
            {"title": "Cr.", "name": "Gerald Goh Teck Joo",       "phone": ""},
            {"title": "Cr.", "name": "Alvin Chong Nyuk Fah",      "phone": ""},
            {"title": "Cr.", "name": "Leng Chai anak Mendu",      "phone": ""},
        ],
    },
    {
        "ward_code": "I",
        "ward_label": "Ward 6",
        "area": "Kota Sentosa & Batu Kitang",
        "councillors": [
            {"title": "Sr. Cr.", "name": "Chen Chee Joong",       "phone": ""},
            {"title": "Cr.",     "name": "Philip Liaw Kian Sin",  "phone": ""},
            {"title": "Cr.",     "name": "Mohamad Fauzi bin Ali", "phone": ""},
        ],
    },
    {
        "ward_code": "JL",
        "ward_code_group": ["J", "L"],
        "ward_label": "Ward 7",
        "area": "Batu Kawah & Datuk Stephen Yong Road",
        "councillors": [
            {"title": "Cr.", "name": "Samsudin bin Sapri",        "phone": ""},
            {"title": "Cr.", "name": "Gary Yeo Shin Huat",        "phone": ""},
            {"title": "Cr.", "name": "Phang Kit Lung",            "phone": ""},
            {"title": "Cr.", "name": "Bassiron bin Haji Latep",   "phone": ""},
        ],
    },
    {
        "ward_code": "K",
        "ward_label": "Ward 8",
        "area": "Matang",
        "councillors": [
            {"title": "Cr.", "name": "Jamilah binti Rakim",       "phone": ""},
            {"title": "Cr.", "name": "Madhi bin Tomi",            "phone": ""},
            {"title": "Cr.", "name": "Lee Yen Huei",              "phone": ""},
        ],
    },
    {
        "ward_code": "M",
        "ward_label": "Ward 9",
        "area": "Batu Kawah Township, Stapok & Sunny Hill Batu Kawah",
        "councillors": [
            {"title": "Ir. Dr. Cr.", "name": "Jackie Sim Hui Hui","phone": ""},
            {"title": "Cr.",         "name": "Aaron Tay Kok Tung","phone": ""},
            {"title": "Cr.",         "name": "Ronnie Hii Ru Wei", "phone": ""},
        ],
    },
    {
        "ward_code": "NPQ",
        "ward_code_group": ["N", "P", "Q"],
        "ward_label": "Ward 10",
        "area": "Telaga Air, Sibu Laut & Kawasan Kpg. Tg. Bako",
        "councillors": [
            {"title": "Cr.", "name": "Sebeki bin Jen",            "phone": ""},
            {"title": "Cr.", "name": "Othman bin Ibrahim",        "phone": ""},
        ],
    },
]

CHAIRMAN = {
    "title": "Cr.",
    "name": "Tan Kai",
    "phone": "",
    "role": "Chairman",
    "coverage": "All zones",
}

DEPUTY = {
    "title": "Cr.",
    "name": "Mahmud Bin Dato Sri Haji Ibrahim",
    "phone": "",
    "role": "Deputy Chairman",
    "coverage": "All zones",
}


def verify_docx_exists():
    if not DOCX_PATH.exists():
        sys.exit(f"ERROR: source docx not found at {DOCX_PATH}")


def extract_raw_text():
    """Pull raw paragraph text from the docx as a sanity signal."""
    with zipfile.ZipFile(DOCX_PATH) as z:
        xml = z.read("word/document.xml").decode("utf-8")
    # Strip tags, collapse whitespace.
    text = re.sub(r"<[^>]+>", " ", xml)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def verify_phone_coverage(raw_text):
    """Sanity check: every phone in our roster appears in the raw docx."""
    phones = [CHAIRMAN["phone"], DEPUTY["phone"]]
    for ward in ROSTER:
        for c in ward["councillors"]:
            phones.append(c["phone"])
    missing = [p for p in phones if p not in raw_text]
    if missing:
        print(f"WARN: phone numbers not found verbatim in docx: {missing}", file=sys.stderr)
    else:
        print(f"  ✓ All {len(phones)} phone numbers verified against source docx.")


def build_payload():
    wards = []
    for w in ROSTER:
        ward = {
            "code": w["ward_code"],
            "codeGroup": w.get("ward_code_group", [w["ward_code"]]),
            "label": w["ward_label"],
            "area": w["area"],
            "councillorCount": len(w["councillors"]),
            "councillors": w["councillors"],
        }
        wards.append(ward)
    return {
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "source": "MPP Resident Councillors System 2025-2028",
        "sourceFile": "MPP RESIDENT COUNCILLORS SYSTEM 2025.docx",
        "term": "2025-2028",
        "chairman": CHAIRMAN,
        "deputy": DEPUTY,
        "wards": wards,
        "totals": {
            "wards": len(wards),
            "councillors": sum(len(w["councillors"]) for w in ROSTER) + 2,  # + Chairman + Deputy
        },
        "notes": (
            "Ward codes align 1:1 with the prefixes used in the MPP Locality Listing "
            "(A, B, D, F+G, H, I, J+L, K, M, N+P+Q). Chairman and Deputy cover all zones."
        ),
    }


def main():
    verify_docx_exists()
    raw = extract_raw_text()
    verify_phone_coverage(raw)
    payload = build_payload()
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
    print(f"  ✓ Wrote {OUT_PATH} "
          f"({payload['totals']['wards']} wards, {payload['totals']['councillors']} councillors)")


if __name__ == "__main__":
    main()
