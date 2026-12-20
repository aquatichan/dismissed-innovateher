# Dismissed — FRONTIER//26 SHIP entry

Solo entry by Aaron Qin. Track: SHIP (functional prototype).

## Try it
- Live demo: https://aquatichan.github.io/dismissed-innovateher/
- Source: https://github.com/aquatichan/dismissed-innovateher

## 60-second judging path
1. **Symptom note → See an example first → Analyze note.** Plain language in,
   structured suggestions out, each traced to the original wording.
2. Confirm one suggestion; expand **Held back for review** to see what the
   extractor abstained on (negated / uncertain / attributed phrases).
3. **When they say…** — eight common brush-offs, what NICE NG73/NG88 and the
   2023 PCOS/PMOS guideline say, and a question to add to the brief.
4. **Patterns** — confirmed entries matched to published symptom lists with
   evidence and limits printed beside them. No risk score, deliberately.
5. **Model lab** — rules vs model vs hybrid on blind notes: 80.7% micro-F1
   (93.1% precision, 71.3% recall), failures inspectable.
6. **Visit brief** — download the one-page PDF a clinician can act on.

## Prior work vs new work (disclosure)
- **Prior work:** Dismissed was conceived, researched, and built Dec 8–13, 2026
  and submitted to InnovateHER (Women's Health & Wellness) on Dec 13, 2026.
  The app, extractor, evaluation, and evidence library in this repository are
  that prior work.
- **New work for FRONTIER//26 (Dec 18–20, 2026):** public hosting of the live
  demo (GitHub Pages workflow in `.github/workflows/pages.yml`), this judging
  path, an adversary/polish pass, and the FRONTIER Devpost submission prep.
- **AI tools:** AI assistance (OpenAI Codex for the original build; Muse for
  the FRONTIER hosting/polish/submission prep) is disclosed per FRONTIER//26
  rules. The app itself runs on-device: no account, notes stay in the browser,
  and every machine-generated field needs user confirmation.
