# Research paper workspace for Dismissed

* `main.tex`, `main.pdf` : the paper (pdflatex + bibtex; `latexmk -pdf main.tex`)
* `refs.bib` : 61 entries, metadata generated from Crossref/PubMed/arXiv records (see `lit/LITERATURE_LEDGER.md`)
* `analysis/` : scripts and JSON outputs behind every number
  * `variant.ts` : parameterized copy of `src/extraction/index.ts` (ablation switches); reproduces the repo counts exactly (`sanity.mjs`)
  * `run_analyses.mjs` -> `results.json` (headline, bootstrap, slices, ablations, thresholds, overlap, errors)
  * `extra.mjs` -> `extra.json` (cycle-threshold conformance, readability)
  * `history_raw.jsonl` : the repo's own evaluator replayed at all 16 commits
  * `make_tables.py`, `make_figs.py` -> `tables/`, `figs/`
* `audit/` : independent audit reports (claims, citations, review)
* The repository source was not modified.

Run: `node --disable-warning=ExperimentalWarning analysis/run_analyses.mjs` (Node 22.18+), then `python3 analysis/make_tables.py && python3 analysis/make_figs.py && latexmk -pdf main.tex`.
