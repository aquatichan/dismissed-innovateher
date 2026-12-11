# Clinical evaluation protocol

**Protocol ID** Dismissed vignette 1.0  
**Status** Runnable fictional-vignette pilot. Clinical validation and participant recruitment are pending.

## Stage 1 — Clinician review of fictional cases

Purpose: compare whether a structured handoff preserves the source history and is usable in a visit. Have a coordinator recruit practicing primary care, adolescent health, or gynecology clinicians for a feasibility run. Assign opaque codes and balance the two schedule parities. The same six cases are presented twice, once as written and once in a prepared brief, with formats counterbalanced across reviewers and separated into two blocks. Both formats are apparent to reviewers. The structured vignettes are curated examples of the target output, so the results describe the handoff format under controlled conditions.

Each presentation asks three yes/no/unclear questions about usefulness, fidelity to source, and a safety-relevant addition or omission. Reviewers may reveal the source for fidelity assessment. Time begins when the vignette opens and ends when the rating is saved. This includes reading and rating. Facilitators should track interruptions separately and collect interview notes outside the app under their designated study workflow. If a pilot presentation raises a safety issue, inspect and adjudicate it before advancing.

Use **Clinical review** in the app. A practice export is labeled and kept separate. Provide only coordinator-assigned study codes to actual reviewers. The app collects no clinician names and ships no results.

```sh
node scripts/summarize-reviews.mjs REVIEW_A.json REVIEW_B.json
node scripts/summarize-reviews.mjs --practice PRACTICE.json
```

Summarize counts by format, named missing or misleading details in facilitator review, and the median within-vignette difference in time. Retain safety concerns and unclear answers. Report denominators, reviewers, protocol version, recruitment, missing/incomplete runs, ordering, and disagreement. Treat the six scenarios as a feasibility set. Neither diagnostic accuracy nor a reduction in time to diagnosis is an endpoint here.

## Stage 2 — Partner-led prospective evaluation

Before collecting any real data, secure a clinical site, a principal investigator, an institutional determination about ethics review, a consent and assent plan where applicable, a privacy and access review, and a written statistical analysis plan. The institutional partner determines the requirements for the setting and jurisdiction. [HHS OHRP guidance](https://www.hhs.gov/ohrp/regulations-and-policy/guidance/faq/quality-improvement-activities/index.html)

A reasonable starting design is to compare usual visit preparation with use of a version-locked Dismissed brief in outpatient visits. The clinical team defines eligibility, randomization, blinding where feasible, sample size, clinically meaningful effects, missing data rules, and stopping criteria. Prefer an independently applied history-completeness rubric as the primary endpoint. Secondary measures can include time reviewing materials, patient-rated preparedness, and discrepancies that could affect care. Downstream testing and referrals can be described with follow-up denominators if the site approves collection. Have independent reviewers assess whether a detail was unsupported, missing, or preserved. Review subgroup sizes before drawing conclusions about teens or specific populations.

Keep consent records, clinical data, and linkage keys in approved institutional systems. Only a site-approved, appropriately secured deployment should be used for participant data. Standard assessment and care remain the responsibility of the study clinicians.
