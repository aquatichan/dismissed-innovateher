# Guideline source audit (what could and could not be verified)

Date: 2026-12-12. Method: automated page reader (HTTP fetch) on primary sources; quotes below are from the fetched text.

| Claim encoded in the app | Source | Result |
|---|---|---|
| Irregular cycle: normal in first year after menarche | Peña et al. 2025, BMC Med, Table 4 rec 1a | Verified ("Normal in the first-year post menarche as part of the pubertal transition") |
| 1 to <3 years: <21 or >45 days | same | Verified |
| 3+ years: <21 or >35 days (also "or < 8 cycles per year") | same | Thresholds verified; the "<8 cycles per year" clause is NOT encoded in the app |
| >90 days for any one cycle from 1 year | same | Verified |
| Adolescent diagnosis needs irregular cycles AND hyperandrogenism | same, abstract | Verified |
| Ultrasound and AMH not used for adolescent diagnosis | same, abstract and Table 4 | Verified for "adolescents"; the app's "within 8 years of a first period" framing was not verified verbatim for ultrasound (the 8-year figure appears in the text for reassessment of at-risk adolescents) |
| One feature in a teen = "increased risk", reassess at or before 8 years post menarche | same, Table 4 rec 3 | Verified |
| Self-assessed excess hair growth "has a high degree of validity and merits close evaluation" | same | Verified (quote present in fetched text) |
| Adolescents' symptoms are "normalised / not taken seriously" per the guideline | same | NOT found in the text we could read verbatim (the remaining ~60% of the article was not read) |
| NICE NG73 rec 1.3.1 symptom list; normal scan does not exclude endometriosis; referral when first treatment fails; NG88 definition/FBC/VWD advice | nice.org.uk | NOT VERIFIED: the site returned HTTP 403 to the automated reader. Needs a manual or clinician check |
| Nnoaham 2012 any-stage AUC 0.683 "without ultrasound" | PubMed abstract | Abstract gives AUC 68.3 for any-stage and notes ultrasound evidence improves prediction; the "without ultrasound" qualifier is NOT confirmed from the abstract. App text and README should be rechecked against the full paper |
| Nnoaham authors state the model "should not be advocated" for self-selected people | quoted in src/patternRules.ts | NOT VERIFIED (not in the abstract) |
| PCOS renamed PMOS (Lancet, May 2026) | PubMed 42119588, doi 10.1016/S0140-6736(26)00717-8 | Verified; "one in eight women" is in the abstract |
