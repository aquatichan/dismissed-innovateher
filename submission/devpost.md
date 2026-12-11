# Dismissed

**Track** — Women’s Health & Wellness  
**Award consideration** — Best AI Project

## Inspiration

It’s hard to fit months of pelvic or period symptoms into a short appointment. WHO reports an average endometriosis diagnostic delay of 4–12 years. We wanted a way to bring a clearer history into the room, especially when symptoms have interrupted school, sleep, work, or activities. [WHO fact sheet](https://www.who.int/news-room/fact-sheets/detail/endometriosis)

## What it does

Dismissed is built around one moment: being told it’s normal. The home screen shows your own words next to how a clinician reads them (“ibuprofen barely touches it” → *pain not controlled by initial treatment*), with the guideline that says so. **When they say…** covers eight common brush-offs (“it’s just a bad period”, “you’re too young”, “your scan was normal”), what NICE and the 2023 PCOS/PMOS guideline actually say, and a calm question you can add to your brief in one tap. Cards that match your own notes come first. **Visits** logs each appointment: what you were told, what was tried and whether it helped. After painkillers and the pill haven’t worked, it points to NICE’s advice to consider referral, and the brief shows the next clinician the whole history in four lines, so each appointment starts where the last one ended.

Because living with dismissed pain is also a mental-health load, a small letter in the corner opens a new supportive note on every tap (40 original notes, no repeats until all are seen), with crisis lines for the US (988), UK and Ireland (Samaritans 116 123) and Childline always shown underneath.

Start with a note, browser-supported on-device dictation, or a screenshot. Dismissed proposes structured details and shows the original wording behind each one. Confirm, edit, or skip anything. The optional diary and guided history add context. The Patterns screen shows which of your entries match published symptom lists (NICE endometriosis and heavy-bleeding guidance, the 2023 PCOS/PMOS guideline), with your own evidence, the source, and a question to bring. It deliberately shows no risk score, because the best symptom-only endometriosis model reached an AUC of only 0.68, and its authors advised against using it outside surgical patients. Download a one-page visit brief with a pain-by-cycle-day chart, the patterns, and your questions.

## How we built it

A TypeScript Web Worker runs deterministic phrase rules and a trained one-vs-rest logistic regression model. The model uses token and character n-grams and semantic cues. Before classification, context rules abstain on statements that are negated, uncertain, attributed, or hypothetical. The experience uses React, Vite, Lucide, Tesseract WebAssembly for OCR, and jsPDF for export. Service-worker caching supports offline use after setup. There is no account: your draft is saved only in your browser’s local storage, an example record opens without touching it, and Quick exit (or Esc twice) leaves instantly for someone on a shared device.

## What we measured

We test on blind notes written by a separate AI agent that never saw the model, rules or vocabulary, frozen before the first run. Our first blind set scored **65.0% micro-F1**. We studied its failures, improved the extractor, then commissioned a second blind set of 80 notes to measure the change honestly: hybrid extraction reached **80.7% micro-F1** (93.1% precision, 71.3% recall). It stayed silent on 13 of 16 denied, attributed or uncertain notes, and every suggestion needs the user's confirmation. Pain relief not helping remains the weakest category (2 of 7). The Model Lab lets judges switch between the blind and development sets, inspect the failures, and try each example in the intake.

A separate Kaggle experiment used 541 clinical records and a shared 135-record holdout. AUROC was 0.884 on structured history proxies and 0.964 after adding labs and ultrasound. The under-25 holdout has only 12 adults and provides no estimate of teen performance. Because irregular cycles and excess hair are themselves diagnostic criteria, part of that 0.884 is circular, so we never present it as a screening accuracy. Dismissed uses aggregate results to show how the available features change what a clinical model can learn. [Dataset](https://www.kaggle.com/datasets/prasoonkottarathil/polycystic-ovary-syndrome-pcos)

## Challenges and what’s next

Phrases such as “cramps” have meanings outside menstrual health, and the app still misses some paraphrases. We built source tracing, manual correction, and downloadable evidence into the flow. Our next step is to compare the quality of briefs from volunteer testers with a first-visit worksheet using the same fictional stories, then ask a clinician to review the format.

## Assets and credits

OpenAI Codex assisted with research, implementation, and testing. Include the updated demo video and screenshots from this folder, and add the public source link when hosted.
