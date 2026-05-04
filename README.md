# Mind Trust CT — Charter School Dashboard

An internal data visualization tool for [The Mind Trust CT](https://mindtrustct.org) to monitor the health of Connecticut's 21 public charter schools using data from the CSDE 2024–25 Annual Reports.

---

## What this does

The dashboard pulls data from the Connecticut State Department of Education (CSDE) charter school annual reports and presents it across three layers:

1. **Sector Overview** — aggregate trends across all 21 schools (enrollment, ELA/Math performance, accountability scores)
2. **School List** — sortable, filterable table for cross-school comparison
3. **School Detail** — deep dive into a single school's academic, demographic, and financial indicators

---

## How the data was built

### Step 1 — PDF extraction (`scripts/extract_data.py`)

CSDE publishes annual reports for each charter school as PDFs at `portal.ct.gov`. The extraction script:

- Downloads all 21 PDFs (cached locally in `data/pdfs/` — re-runs only fetch new ones)
- Parses each PDF with [pdfplumber](https://github.com/jsvine/pdfplumber) using regex patterns tuned to the CSDE report layout
- Outputs a clean JSON file at `data/schools.json`

**To regenerate the data:**
```bash
pip install pdfplumber requests
python scripts/extract_data.py
```

### Step 2 — React dashboard (`dashboard/`)

Built with Vite + React + Tailwind CSS + Recharts. The app reads `data/schools.json` at build time (bundled as a static asset).

**To run locally:**
```bash
cd dashboard
npm install
npm run dev
# → http://localhost:5173/ct-charter-dashboard/
```

The app has a simple password gate. Contact the project owner for credentials.

---

## Project structure

```
Mind Trust Data Viz/
├── scripts/
│   └── extract_data.py       # Downloads PDFs, parses, outputs schools.json
├── data/
│   ├── schools.json           # Extracted data for all 21 schools
│   └── pdfs/                  # Cached PDF source files (gitignored)
├── dashboard/
│   ├── src/
│   │   └── components/
│   │       ├── Login.jsx      # Password gate
│   │       ├── SectorOverview.jsx  # Layer 1: aggregate view
│   │       ├── SchoolList.jsx      # Layer 2: comparison table
│   │       └── SchoolDetail.jsx    # Layer 3: school deep dive
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Data source

Connecticut State Department of Education — [Charter School Annual Reports 2024–25](https://portal.ct.gov/sde/charter-schools/charter-school-annual-reports)

Fields extracted per school: enrollment, ELA Performance Index, Math Performance Index, chronic absenteeism rate, accountability score, accountability category, demographic breakdowns, and financial summary.
