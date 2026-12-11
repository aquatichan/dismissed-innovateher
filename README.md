# Dismissed

Dismissed helps teens and young adults organize a recurring period or pelvic symptom history before an appointment. It opens empty and saves to the browser's local storage, with no account and nothing sent to a server. An example record (made-up notes from a 16-year-old) is one tap away and never overwrites your own. It runs locally, with a guided history, dated diary, trends, and a patient-prepared PDF.

## Run and verify

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
npm test
npm run evaluate
npm run build
npm run preview
```

The production build is in `dist/`. Use HTTPS or localhost for the service worker. The first online production visit primes offline access. OCR assets are cached on first use. Dictation uses an on-device English pack where the browser offers one; otherwise the person can opt in to the browser's own speech service, which is labelled as leaving the device. A mobile browser with an available share sheet can share the generated PDF. The desktop fallback downloads the file.

## Try the judging path

1. On **Symptom note**, choose **See an example first**, then **Analyze note**. The example includes paraphrases and an uncertain phrase.
2. Confirm a suggestion. Edit another and expand **Held back for review** to inspect what the extractor abstained on.
3. Open **Visits** to see three earlier appointments and add the referral question. Open **When they say…** and add a question to the brief. Open **Patterns** to see what the example record matches, with evidence, sources and the PMOS checklist.
4. In **Model lab**, compare rules-only, model-only, and hybrid predictions. Open a mismatch or filter the cases by scenario.
5. Open **Trends** for six months of example observations. In **Visit brief**, suggest questions, choose sections and dates, and download the one-page PDF.
6. In **Evidence → Offline benchmark**, compare how clinical feature access and small subgroup sizes change the interpretation of model results.

## Words to clinical language, and “When they say…”

The home screen pairs each confirmed detail (or three labelled examples when empty) with the guideline phrase a clinician would use and its source (`src/dismissals.ts`, `clinicalReading`). **When they say…** lists eight common dismissals with what NICE NG73, NICE NG88 and the 2023 PCOS/PMOS guideline say, and a question that can be added to the brief. Cards that match the person's confirmed details are sorted first. A test checks every card is sourced and every question fits the brief's 120-character field.

## Visits

**Visits** logs each appointment: who was seen, which common brush-offs were heard, what was tried or ordered, whether it helped, and the next step (`src/visitLog.ts`). When painkillers or hormonal treatment are logged with no change or worse and no referral yet, the screen cites NICE NG73's advice to consider referral when initial treatment is not effective, and offers a referral question for the brief. The brief itself states only the facts: the number of visits, the latest three, and what was tried without enough improvement. The one-page PDF shrinks the chart, then trims the longest sections, before anything can spill past the footer.

## Text extraction

A dedicated browser worker runs the same code as the command-line evaluation. The pipeline preserves exact source spans, checks for negation, uncertainty, attributed statements and hypotheticals, then compares phrase rules with one-vs-rest logistic regression. The model uses token and character n-grams and semantic cues, trained deterministically on 89 hand-written synthetic snippets across ten symptom categories. The 0.66 emission threshold is an engineering choice for the demo and the scores are uncalibrated extraction signals.

**Blind held-out set 2 (the number to quote).** 80 notes written by a fresh agent with no access to the code, frozen after the last extractor change (`src/extraction/blind-cases-2.json`, SHA-256 `5327752b…`, checked by a test) and run once. Micro-averaged over ten labels:

| Mode | Precision | Recall | F1 |
| --- | ---: | ---: | ---: |
| Rules | 95.5% | 68.1% | 79.5% |
| Model | 80.0% | 21.3% | 33.6% |
| Hybrid | 93.1% | 71.3% | 80.7% |

13 of 16 denied, attributed, hypothetical or uncertain notes produced nothing, and 10 of 12 off-topic controls were clean. Recall by category: impact 10/11, bowel 6/7, bladder 6/7, timing 10/12, bleeding 7/9, sex 5/7, androgen 5/7, pain 11/18, cycle 5/9, and pain relief not helping 2/7, which is still the weakest. The logistic model adds little on top of the rules on unseen text; most of the lift comes from rules plus the abstention checks. Every suggestion needs the user's confirmation, and anything missed can be added by hand. Run `npm run evaluate -- --blind`.

**How we got here.** Blind set 1 (72 notes) scored 65.0% F1 on its single run. We then studied its errors and widened the phrasing for relief, cycle, impact and pain, fixed negation handling, and tightened the other-person check. That made set 1 development data (it now scores 83.1%, `--blind-1`), so we commissioned set 2 to measure the change honestly.

**Development set.** 59 notes used while building, where some cue words were chosen after seeing the notes. Hybrid scores 89.5% F1 here.

Any change made after looking at blind-set errors turns it into a development set, so improved numbers need a new blind set.

After set 2 was run, a final scan with hand-written probe notes (not taken from set 2) fixed a few holes: “ibuprofen helps” no longer reads as relief failing, “can’t do gym” counts as impact, notes attributed to TikTok or Google and already-resolved pain are held back, and fever or a possible pregnancy with pain raises the urgent card. Re-running set 2 now gives 81.4% F1, but that run is no longer blind, so 80.7% above stays the number to quote.

Cases include for example a sports-related leg cramp and spilled paint, which exposed false positives. The model and holdout were built by the project team around a small set of English-language examples. External extraction performance, clinical utility, and performance on other languages remain unmeasured. To inspect all predictions, run `npm run evaluate -- --json`.

User confirmation gates every machine-generated field. Notes and screenshots are processed on-device. The app stores input in memory by default, with optional local resume on the same browser and explicit JSON export and deletion. Local resume is readable by someone with access to that browser profile.

## Patterns, not scores

The **Patterns** screen and the brief match what the user confirmed, answered or logged against published symptom lists, and print the limits beside them. Each pattern shows the user's own evidence, why a clinician may ask, its source, and a question to bring. Nothing estimates a probability.

- Symptom groups follow NICE NG73 rec. 1.3.1 (period pain affecting daily life, deep pain during or after sex, period-related bowel and urinary symptoms) and NICE NG88 for heavy bleeding.
- Bowel and bladder pain are separate categories. In [Nnoaham et al. 2012](https://doi.org/10.1016/j.fertnstert.2012.04.022), pain on opening the bowels during periods and a history of benign ovarian cysts were the strongest predictors in both phases, while urinary pain in general was not.
- The study validated its models only in 18–45-year-olds already booked for laparoscopy (any-stage AUC 0.683 without ultrasound) and states the tool "should not be advocated" for self-selected people. That is why Dismissed shows patterns instead of a risk score.
- The PMOS (formerly PCOS) checklist applies the [2023 guideline's adolescent recommendations](https://doi.org/10.1186/s12916-025-03901-w): irregular cycles judged by years since a first period (first year normal; 1–3 years <21 or >45 days; 3+ years <21 or >35 days; >90 days in any cycle), ultrasound and AMH not used within 8 years of a first period, and one feature in a teen described as possible increased risk with reassessment. Every criterion that needs an exam or test says so.
- Notes containing fainting or similar wording show urgent-care guidance.

## Clinical research and scope

- The offline [clinical feature experiment](scripts/pcos-benchmark.md) uses a fixed holdout of 135 of 541 Kaggle records. AUROC totals were 0.884 on structured history proxies, 0.893 with labs, and 0.964 with ultrasound added. The under-25 holdout contains 12 adults aged 20–24. Irregular cycles and excess hair are themselves diagnostic criteria, so part of the 0.884 is built into the labels rather than learned. It is not comparable to Nnoaham's 0.68. The clinical experiment is separate from the note extractor and the published app contains aggregate results only.
- The 28 guided-history prompts are original appointment-prep wording inspired by research domains. The official WHSS instrument and Oxford’s licensed EHP-30 need instrument review and permission before reproduction. [WHSS study](https://pubmed.ncbi.nlm.nih.gov/22657249/) · [Oxford EHP licensing](https://innovation.ox.ac.uk/licence-details/endometriosis-health-profile-ehp)
- The evidence library distinguishes adolescent and adult PMOS criteria. Disease scoring, interpreting personal test values, and clinical validation require real clinical review and data. [Adolescent guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC11899933/)
- Future work includes clinician and volunteer review, multilingual validation, wearable integrations, consented community stories, and an independent review of the relay for clinical deployment. A prospective outcome study depends on a clinical partner. [ESHRE guideline](https://academic.oup.com/hropen/article/2022/2/hoac009/6537540)

## Submission

The [Devpost draft](submission/devpost.md), [demo video](submission/demo.mp4), [intake screenshot](submission/prototype.png), and [model lab screenshot](submission/model-lab.png) are local. Add the source repository link when the code is hosted.

## Partner workflows

These screens are hidden in the judged build because they need the Node relay or licensed questionnaire files. Build with `VITE_PARTNER_FEATURES=true` to show them. Run `VITE_PARTNER_FEATURES=true npm run build && npm start` and open `http://127.0.0.1:4174/` for encrypted cross-device draft transfer and read-only clinician links. Use fictional data in this prototype. [Relay operation and trust model](docs/encrypted-relay.md)

**Questionnaires** links to the official WHSS and EHP-30 sources and renders authorized electronic packages locally. **Clinical review** runs a counterbalanced fictional-vignette exercise, with separate study and practice exports. [Instrument workflow](docs/questionnaires.md) · [Evaluation protocol](docs/clinical-validation.md)
