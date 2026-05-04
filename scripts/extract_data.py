#!/usr/bin/env python3
"""
Extract charter school data from CSDE 2024-25 annual report PDFs.
Run: python scripts/extract_data.py
Outputs: data/schools.json
"""

import json
import re
import sys
import time
from pathlib import Path

try:
    import requests
    import pdfplumber
except ImportError:
    print("Missing dependencies. Run: pip install pdfplumber requests")
    sys.exit(1)

# ── School list ──────────────────────────────────────────────────────────────

SCHOOLS = [
    {"slug": "afba",          "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/afba_ar.pdf"},
    {"slug": "afha",          "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/afha_ar.pdf"},
    {"slug": "amistad",       "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/amistad_ar.pdf"},
    {"slug": "btwa",          "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/btwa_ar.pdf"},
    {"slug": "brass_city",    "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/brass_city_ar.pdf"},
    {"slug": "capital_prep",  "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/capital_prep_ar.pdf"},
    {"slug": "common_ground", "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/common_ground_ar.pdf"},
    {"slug": "eccp",          "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/eccp_ar.pdf"},
    {"slug": "ecms",          "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/ecms_ar.pdf"},
    {"slug": "explorations",  "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/explorations_ar.pdf"},
    {"slug": "great_oaks",    "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/great_oaks_ar.pdf"},
    {"slug": "highville",     "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/highville_ar.pdf"},
    {"slug": "integrated_day","url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/integrated_day_ar.pdf"},
    {"slug": "isaac",         "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/isaac_ar.pdf"},
    {"slug": "jumoke_academy","url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/jumoke_academy_ar.pdf"},
    {"slug": "new_beginnings","url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/new_beginnings_ar.pdf"},
    {"slug": "odyssey",       "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/odyssey_ar.pdf"},
    {"slug": "parkcityprep",  "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/parkcityprep_ar.pdf"},
    {"slug": "sidebyside",    "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/sidebyside_ar.pdf"},
    {"slug": "scse",          "url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/scse_ar.pdf"},
    {"slug": "bridge_academy","url": "https://portal.ct.gov/-/media/sde/charter-schools/charter-annual-reports/bridge_academy.pdf"},
]

# ── Helpers ───────────────────────────────────────────────────────────────────

def download_pdf(url, cache_dir):
    slug = url.split("/")[-1].replace(".pdf", "")
    path = cache_dir / f"{slug}.pdf"
    if path.exists():
        return path
    print(f"  Downloading {url} ...")
    r = requests.get(url, timeout=60, headers={"User-Agent": "Mozilla/5.0"})
    r.raise_for_status()
    path.write_bytes(r.content)
    time.sleep(0.5)
    return path


def _num(s):
    if s is None:
        return None
    s = str(s).strip().replace("%", "").replace(",", "").replace("$", "").replace(" ", "")
    if s in ("", "N/A", "NA", "--", "n/a", "*", "†", "-"):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def _int(s):
    v = _num(s)
    return int(v) if v is not None else None


def ce(v):
    """Normalize a table cell value: strip, collapse newlines/whitespace."""
    if v is None:
        return ""
    return re.sub(r"\s+", " ", str(v)).strip()


MAX_PAGES = 20  # all structured data appears within first ~12 pages; cap at 20 for safety

def get_all_tables(pdf):
    result = []
    for i, page in enumerate(pdf.pages[:MAX_PAGES]):
        for table in (page.extract_tables() or []):
            result.append((i, table))
    return result


def full_text(pdf):
    parts = []
    for page in pdf.pages[:MAX_PAGES]:
        t = page.extract_text()
        if t:
            parts.append(t)
    return "\n".join(parts)


def find_val(tables, *frags):
    """
    Search ALL cells of ALL table rows for any cell containing all `frags` (case-insensitive).
    Return the first non-empty cell that appears AFTER the matching cell in the same row.

    This handles PDFs where labels are in any column and values follow immediately after.
    """
    for _, table in tables:
        for row in table:
            cells = [ce(x) for x in row]
            for col_idx, cell_val in enumerate(cells):
                if cell_val and all(f.lower() in cell_val.lower() for f in frags):
                    for v in cells[col_idx + 1:]:
                        if v:
                            return v
    return None


def find_next_row(tables, *frags):
    """
    Find a row where ANY cell contains all `frags`.
    Return the next row as a list of non-empty strings.
    """
    for _, table in tables:
        for idx, row in enumerate(table):
            cells = [ce(x) for x in row]
            if any(all(f.lower() in c.lower() for f in frags) for c in cells if c):
                if idx + 1 < len(table):
                    return [ce(x) for x in table[idx + 1]]
    return None


def find_val_combined(tables, *frags):
    """
    Find a row where the combined text of ALL cells contains all `frags`.
    Return the last non-empty cell in that row.
    Used for multi-cell label rows (e.g. chronic absenteeism: label+subgroup+value split across cells).
    """
    for _, table in tables:
        for row in table:
            cells = [ce(x) for x in row]
            combined = " ".join(cells)
            if all(f.lower() in combined.lower() for f in frags):
                for v in reversed(cells):
                    if v and re.match(r"[\d.]+%?$", v.strip()):
                        return v
    return None


def text_search(text, *patterns):
    """Try each regex pattern in order, return first match group(1)."""
    for pat in patterns:
        m = re.search(pat, text, re.IGNORECASE | re.DOTALL)
        if m:
            return m.group(1).strip()
    return None


# ── Per-section extractors ────────────────────────────────────────────────────

def extract_school_info(tables, text):
    info = {}

    # Name: find row containing "Name of Charter School:", take col 0 of next row
    row = find_next_row(tables, "Name of Charter School")
    if row:
        # First non-empty cell = school name
        info["name"] = next((c for c in row if c), None)
    else:
        info["name"] = text_search(text, r"Name of Charter School:.*?\n(.+?)(?:\s{3,}|\d{4})")

    # City: find row containing "City/Zip Code:", take col after label in THAT row's next row
    row = find_next_row(tables, "City/Zip Code")
    if row:
        # The city/zip is usually the second value in the next row; take non-empty after index 0
        city_zip = next((c for c in row[1:] if c), row[0] if row else None)
        info["city"] = re.split(r",", city_zip)[0].strip() if city_zip else None
    else:
        m = re.search(r"City/Zip Code:.*?\n(.+?),", text, re.IGNORECASE | re.DOTALL)
        if m:
            # Get last word before comma from the address line
            info["city"] = m.group(1).split()[-1].strip()
        else:
            info["city"] = None

    # Director: next row after "School Director:"
    row = find_next_row(tables, "School Director:")
    info["director"] = next((c for c in row if c), None) if row else None

    # Grades + charter term: next row after "Grades Authorized"
    row = find_next_row(tables, "Grades Authorized")
    if row:
        non_empty = [c for c in row if c]
        info["grades"] = non_empty[0] if non_empty else None
        info["charter_term"] = non_empty[1] if len(non_empty) > 1 else None
    else:
        info["grades"] = None
        info["charter_term"] = None

    return info


def extract_accountability(tables):
    acc = {}

    for _, table in tables:
        for row in table:
            cells = [ce(x) for x in row]
            for cell_val in cells:
                m = re.search(r"School Category:\s*(\d)", cell_val)
                if m:
                    acc["school_category"] = int(m.group(1))
                    break
            else:
                continue
            break
        else:
            continue
        break
    else:
        acc["school_category"] = None

    val = find_val(tables, "Charter School Accountability Index")
    acc["accountability_index"] = _num(val)

    return acc


def extract_performance(tables):
    perf = {}

    def pval(*frags):
        return _num(find_val(tables, *frags))

    perf["ela_pi_all"]            = pval("ELA Performance Index", "All Students")
    perf["ela_pi_high_needs"]     = pval("ELA Performance Index", "High Needs")
    perf["math_pi_all"]           = pval("Math Performance Index", "All Students")
    perf["math_pi_high_needs"]    = pval("Math Performance Index", "High Needs")
    perf["sci_pi_all"]            = pval("Science Performance Index", "All Students")
    perf["sci_pi_high_needs"]     = pval("Science Performance Index", "High Needs")
    perf["ela_growth_all"]        = pval("ELA Academic Growth", "All Students")
    perf["ela_growth_high_needs"] = pval("ELA Academic Growth", "High Needs")
    perf["math_growth_all"]       = pval("Math Academic Growth", "All Students")
    perf["math_growth_high_needs"]= pval("Math Academic Growth", "High Needs")
    perf["elp_literacy"]          = pval("English Language Proficiency", "Literacy")
    perf["elp_oral"]              = pval("English Language Proficiency", "Oral")

    return perf


def extract_outcomes(tables):
    out = {}

    def pval(*frags):
        return _num(find_val(tables, *frags))

    # Chronic absenteeism: label, subgroup, and value split across cells in same row
    out["chronic_absenteeism_all"]        = _num(find_val_combined(tables, "Chronic Absenteeism", "All Students"))
    out["chronic_absenteeism_high_needs"] = _num(find_val_combined(tables, "Chronic Absenteeism", "High Needs"))

    # Fallback: some PDFs put chronic absenteeism in a different format
    if out["chronic_absenteeism_all"] is None:
        out["chronic_absenteeism_all"] = _num(find_val(tables, "Chronic Absenteeism", "All Students"))
    if out["chronic_absenteeism_high_needs"] is None:
        out["chronic_absenteeism_high_needs"] = _num(find_val(tables, "Chronic Absenteeism", "High Needs"))

    # For the "next row" pattern (High Needs CA follows All Students CA row)
    if out["chronic_absenteeism_high_needs"] is None:
        for _, table in tables:
            for idx, row in enumerate(table):
                cells = [ce(x) for x in row]
                combined = " ".join(cells)
                if "chronic absenteeism" in combined.lower() and "all students" in combined.lower():
                    if idx + 1 < len(table):
                        next_cells = [ce(x) for x in table[idx + 1]]
                        if "high needs" in " ".join(next_cells).lower():
                            for v in reversed(next_cells):
                                if v and re.match(r"[\d.]+%?$", v):
                                    out["chronic_absenteeism_high_needs"] = _num(v)
                                    break
                    break

    out["ccr_taking"]            = pval("Preparation for CCR", "Taking Courses")
    out["ccr_passing"]           = pval("Preparation for CCR", "Passing Exams")
    out["on_track_graduation"]   = pval("On-track to High School Graduation")
    out["graduation_4yr"]        = pval("4-year Graduation")
    out["graduation_6yr"]        = pval("6-year Graduation")
    out["postsecondary_entrance"]= pval("Postsecondary Entrance")
    out["physical_fitness"]      = pval("Physical Fitness")
    out["arts_access"]           = pval("Arts Access")

    return out


def extract_finance(tables):
    fin = {}

    def fval(*frags):
        return _num(find_val(tables, *frags))

    fin["total_margin"]        = fval("Total margin")
    fin["debt_to_asset"]       = fval("Debt to asset ratio")
    fin["debt_service"]        = fval("Debt service coverage")
    fin["current_asset_ratio"] = fval("Current asset ratio")
    fin["days_cash"]           = fval("Days of")
    fin["cash_flow"]           = fval("Cash flow")

    return fin


def extract_enrollment(tables, text=""):
    enr = {}

    enr["total_enrollment"] = _int(find_val(tables, "Student Enrollment:"))
    # Fallback: some schools put enrollment only in narrative text
    if enr["total_enrollment"] is None:
        m = re.search(r"Student Enrollment:\s*([\d,]+)", text)
        if not m:
            m = re.search(r"Enrollment as of \S+\s*=\s*([\d,]+)", text, re.IGNORECASE)
        if not m:
            m = re.search(r"served\s+([\d,]+)\s+students", text, re.IGNORECASE)
        if m:
            enr["total_enrollment"] = _int(m.group(1))
    # Last fallback: read the "Total" column from the grade-by-grade enrollment table
    if enr["total_enrollment"] is None:
        for _, table in tables:
            for idx, row in enumerate(table):
                cells = [ce(x) for x in row]
                combined = " ".join(cells)
                # Header row contains grade levels and "Total"
                if "total" in combined.lower() and any(g in combined for g in ["PK", "K\n", " K ", "Grades"]):
                    # Value row follows
                    if idx + 1 < len(table):
                        val_cells = [ce(x) for x in table[idx + 1]]
                        # Take last numeric cell (Total column)
                        for v in reversed(val_cells):
                            if v and re.match(r"^\d+$", v):
                                enr["total_enrollment"] = _int(v)
                                break
                    break
    enr["pct_el"]           = _num(find_val(tables, "EL/ML"))
    enr["pct_frl"]          = _num(find_val(tables, "Free/Reduced-Price Meals"))
    enr["pct_swd"]          = _num(find_val(tables, "students with disabilities"))

    enr["n_american_indian"] = _int(find_val(tables, "American Indian"))
    enr["n_asian"]           = _int(find_val(tables, "Asian:"))
    enr["n_black"]           = _int(find_val(tables, "Black/African"))
    enr["n_hispanic"]        = _int(find_val(tables, "Hispanic/Latino"))
    enr["n_native_hawaiian"] = _int(find_val(tables, "Native Hawaiian"))
    enr["n_two_or_more"]     = _int(find_val(tables, "Two or More"))
    enr["n_white"]           = _int(find_val(tables, "White:"))

    # Compute race percentages from counts
    total = enr.get("total_enrollment")
    for suffix in ["american_indian", "asian", "black", "hispanic",
                   "native_hawaiian", "two_or_more", "white"]:
        n = enr.get(f"n_{suffix}")
        if n is not None and total:
            enr[f"pct_{suffix}"] = round(n / total * 100, 1)
        else:
            enr[f"pct_{suffix}"] = None

    return enr


def extract_waitlist(tables):
    row = find_next_row(tables, "Waitlist:")
    return {
        "waitlist_current": _int(row[0]) if row else None,
        "waitlist_next":    _int(next((c for c in row[1:] if c), None)) if row else None,
    }


# ── Main extractor ─────────────────────────────────────────────────────────────

def extract_school(slug, pdf_path):
    print(f"  Parsing {pdf_path.name} ...")
    with pdfplumber.open(pdf_path) as pdf:
        tables = get_all_tables(pdf)
        text = full_text(pdf)

    data = {"slug": slug}
    data.update(extract_school_info(tables, text))
    data.update(extract_accountability(tables))
    data.update(extract_performance(tables))
    data.update(extract_outcomes(tables))
    data.update(extract_enrollment(tables, text))
    data.update(extract_finance(tables))
    data.update(extract_waitlist(tables))

    return data


# ── Entry point ────────────────────────────────────────────────────────────────

def main():
    project_root = Path(__file__).parent.parent
    cache_dir = project_root / "data" / "pdfs"
    cache_dir.mkdir(parents=True, exist_ok=True)
    out_path = project_root / "data" / "schools.json"

    schools_data = []
    errors = []

    for school in SCHOOLS:
        slug = school["slug"]
        print(f"\n[{slug}]")
        try:
            pdf_path = download_pdf(school["url"], cache_dir)
            record = extract_school(slug, pdf_path)
            schools_data.append(record)
            print(f"  OK — {record.get('name')} | enroll: {record.get('total_enrollment')}, "
                  f"ELA PI: {record.get('ela_pi_all')}, CA: {record.get('chronic_absenteeism_all')}")
        except Exception as e:
            import traceback
            print(f"  ERROR: {e}")
            traceback.print_exc()
            errors.append({"slug": slug, "error": str(e)})
            schools_data.append({"slug": slug, "name": None, "error": str(e)})

    out_path.write_text(json.dumps(schools_data, indent=2))
    print(f"\nWrote {len(schools_data)} schools to {out_path}")

    if errors:
        print(f"\nErrors ({len(errors)}):")
        for e in errors:
            print(f"  {e['slug']}: {e['error']}")


if __name__ == "__main__":
    main()
