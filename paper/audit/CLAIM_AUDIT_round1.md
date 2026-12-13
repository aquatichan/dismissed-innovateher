# CLAIM_AUDIT, round 1 (fresh Codex reviewer, read-only, zero prior context; model per local codex config)

I could not write `CLAIM_AUDIT.md`: the workspace is read-only, and the request for permission to create the file was rejected by automatic approval review.

The audit’s provisional verdict is **PASS_WITH_FIXES**. The reported extraction and PCOS tables largely match the supplied aggregates at their displayed precision. The headroom calculation, PPV/NPV arithmetic, 26 missed labels across 19 notes, and 13 labels across eight notes with a recorded negation abstention also check out.

The main fixes are:

- The asserted-negation description omits that a relief exception also permits a pain suggestion. The code disables model suggestions for asserted-negation matches.
- The figure says everything shown runs on-device, but the documentation says dictation can use an external browser speech service with consent.
- The headline table labels set 2 “frozen” while displaying post-fix scores. Its caption clarifies this, but the row label should too.
- The 13-label error category is described as involving contractions, although some examples use “not” or “used to.” The error records also do not prove that all 13 labels would be recovered by a scope fix.
- The threshold range describes seven tested values, not every value between 0.40 and 0.90. The PCOS comparison adds labs **and** ultrasound to history features, not ultrasound alone.
- Claims that a five-point difference cannot be distinguished from noise, that diagnostic circularity explains the AUROC, and that the card explanations are the least accessible text in the whole product exceed the supplied evidence.

The package lacks the complete application, analysis scripts, repository history, primary literature and guideline texts. Consequently, several universal behavior claims, historical and independence claims, reproducibility claims, and the 143-point guideline comparison could only be checked against project summaries, not independently verified. I did not complete a reliable exhaustive per-class claim count.

Automatic approval review rejected the action to create `CLAIM_AUDIT.md` in the read-only workspace; no report file was written.