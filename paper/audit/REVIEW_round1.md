# REVIEW, round 1 (fresh Codex reviewer, read-only, zero prior context; model per local codex config)

I could not write `REVIEW.md` because the workspace is read-only and the approval request failed. The review is below.

## Summary

The paper presents Dismissed, a local-first visit-preparation prototype for people with menstrual and pelvic symptoms. It argues that sourced, user-confirmed extraction, guideline-linked patterns without risk scores, clinical-language translations, and a one-page brief respond to diagnostic delay and dismissal. Its principal empirical contribution is an offline, commit-resolved evaluation of a rule-plus-logistic-regression extractor on synthetic notes, including ablations and error analysis. It also critiques a PCOS benchmark and checks selected encoded cycle thresholds. It reports no patient, clinician, or clinical outcome study; the proposed clinician vignette study is a protocol only.

## Strengths

- The paper clearly distinguishes the first blind run from later adaptive analysis. It reports counts, note-level bootstrap intervals, paired comparisons, and negative findings for the learned component.
- The blocker ablations and concrete examples expose an actionable negation-scope problem. Reporting false outputs on empty-label notes alongside F1 is useful.
- The PCOS discussion identifies threats from diagnostic-criterion inputs, prevalence, and a tiny young-adult subgroup, while acknowledging that the experiment was not rerun.
- The design draws on relevant work on dismissal, patient-generated data, privacy, and clinical NLP. The manuscript does not pretend that its planned pilot has happened.

## Major weaknesses, ranked by severity

1. **The evaluation does not establish performance on the intended population or reliable ground truth.** All notes and labels are synthetic, with one language-model agent per blind set. The paper does not describe independent human annotation, adjudication, annotation guidelines, or label-quality checks. A generator without code access is not necessarily independent of model-assisted development or representative of patient language. The clean result is 67 true positives, 5 false positives, and 27 misses on 80 synthetic notes; the current-code result is adaptive. These are useful debugging findings, not evidence that the extractor works for young patients.  
   **Minimal fix:** Freeze the system and evaluate it on separately collected, consented target-user notes, with documented sampling, independent annotation, disagreement, and adjudication. Report the frozen version’s counts and intervals. If infeasible, recast the paper as a synthetic engineering case study and remove patient-facing performance implications, acknowledging that the venue-fit limitation remains substantial.

2. **The HCI contribution is asserted rather than evaluated.** No target users or clinicians assessed confirmation, source spans, patterns, translation, the brief, or the workflow. A literature-to-design mapping cannot establish comprehension, benefit, faithful preservation of a patient’s account, or clinical usefulness. The six-vignette protocol is not evidence.  
   **Minimal fix:** Conduct and report a formative study with intended users and clinicians using representative tasks and artifacts. Examine comprehension, correction, omissions, burden, and perceived safety. Otherwise narrow the contribution to design rationale and offline extraction.

3. **Clinical and safety-critical content is insufficiently verified.** The manuscript admits that NICE paraphrases have not been checked against the source, the eight-year statement is not verified verbatim, an irregular-cycle criterion is missing, and no clinician reviewed the content. Urgent-care and self-harm detection are described but excluded from evaluation. Disclaimers and user confirmation do not establish safe interpretation or escalation.  
   **Minimal fix:** Have qualified clinicians independently check each displayed clinical claim and action against current primary guidance, document discrepancies and corrections, and evaluate urgent/crisis behavior with a documented safety-oriented test set including misses. Otherwise remove those features from the claimed contribution and mark them unvalidated.

4. **The extraction task and abstention evidence are underspecified.** The paper reports note-category labels but does not adequately explain gold-label rules for uncertainty, past symptoms, severity, repeated mentions, and multiple experiencers, or who assigned them. Category agreement does not measure source-span correctness, abstention reason, or whether a missed suggestion is visible to the user. Five of 28 empty-label notes produce output; this is not a general safety or selective-prediction measure. Several blockers have no observed effect on set 2.  
   **Minimal fix:** Publish the prompts, annotation schema, note-level gold labels, and annotation process. Report span and context accuracy, false negatives and false positives on a deliberately constructed context challenge set, and coverage and abstention denominators. Qualify blocker-specific conclusions where examples are absent.

5. **The supplied submission is not independently reproducible or buildable on its face.** `main.tex` references `figs/*.pdf`, but the four PDFs supplied are in the top-level directory; `refs` is absent. The claimed repository, evaluator, scripts, datasets, and commit history are not in the supplied directory, and the manuscript identifies no accessible repository or immutable release. The replay, hashes, and generated results therefore cannot be checked from these materials.  
   **Minimal fix:** Provide a self-contained, compilable source package with matching figure paths and bibliography, plus an accessible archived repository, exact revision, data and label artifacts, and commands sufficient to reproduce the tables. Supply an equivalent anonymous archive if needed for review.

6. **The PCOS analysis consumes space without a verifiable connection to the evaluated intervention.** The classifier is not used by the app, the data and experiment were not independently obtained or rerun, and label construction is unverified. Criterion overlap makes circularity plausible, but its degree depends on how labels were made. The figure’s cross-task endometriosis AUC invites comparison despite its warning, and the under-25 ultrasound bootstrap interval of [1.000, 1.000] misleadingly conveys certainty from six positives and six negatives.  
   **Minimal fix:** Move this to a short, explicitly illustrative sidebar or supplement; remove the cross-task reference line and degenerate subgroup interval; distinguish documented label construction from inferred criterion overlap. Retain it as an empirical contribution only if the data, labels, and analysis can be verified.

## Claims stronger than the evidence

- **“The measurable part of the system works as designed on fresh synthetic text”** and **“behaves as intended”** overstate a narrow test: the clean run misses 27 of 94 labels, and current-code analysis finds five false positives and 26 misses. State the counts and synthetic setting.
- **“Context blockers … drive the safety behavior”** describes component effects on a small artificial set, not demonstrated safety. Several blockers had no measurable effect on set 2.
- **“A reproducible evaluation … across all 16 commits”** is not independently assessable from the supplied package. Provide an accessible release and exact inputs.
- **“The learned model is strong only where it saw similar text”** and the assertion that lexical properties explain part of the gap exceed the observational comparison: note set, length, generator, vocabulary, and difficulty change together. Present these as possible explanations.
- **“Clinical phrase” and “translation”** suggest validated semantic equivalence. Source links and confirmation do not establish faithful translation; call these unvalidated mappings.
- **Agreement at 143 grid points** is a bounded test, not full guideline conformance. Keep the omitted fewer-than-eight-cycles criterion and unverified eight-year wording adjacent to the headline result.

## Missing related work or comparisons

The paper already cites NegEx, ConText, cTAKES, patient-generated-data work, menstrual tracking, and question prompt lists. The main gap is comparative evidence: an applicable negation/context baseline, a simple keyword-only or no-extraction workflow, and a manually prepared visit brief. These would show what the added mechanisms and interface buy.

The paper should also discuss concrete existing menstrual or pelvic-symptom visit-preparation tools and validated instruments, including differences in target users, provenance, and evidence, rather than relying mainly on broad tracking literature. Comparisons should use the same frozen notes or tasks and acknowledge adaptations and domain mismatch.

## Ethics, safety, and scope

The paper correctly recognizes that self-advocacy can shift responsibility to patients. It should also address false reassurance from omitted symptoms, alarm or anchoring from unsupported patterns, inaccuracies introduced by brief trimming, accessibility and reading level, and risks for users on shared devices or under coercive monitoring.

Local storage reduces some exposures but does not establish privacy or security. OCR, dictation, exports, backups, browser behavior, quick exit, and optional relay links need explicit boundaries and verification. Explain what happens when urgent or self-harm wording is missed and what users are told about detection limits.

For prospective work with minors and intimate health data, specify recruitment, assent and consent, privacy protections, distress procedures, and clinical escalation with appropriate ethics review. The present fictional-note evaluation is not a human-subject safety study.

## Assessment

**Score: 3/10. Verdict: not ready.** The paper contains a transparent engineering audit and useful negative results, but its central evidence is synthetic, its patient-facing design and clinical content are unvalidated, and the supplied package prevents independent verification.

The three highest-value changes are:

1. Freeze and evaluate the extractor on independently annotated, authentic target-user text, or explicitly recast the work as a synthetic engineering case study.
2. Obtain clinician verification of clinical and safety content and conduct a focused formative evaluation of the user and clinician workflow.
3. Release a compilable, complete, immutable artifact with the bibliography, correctly located figures, evaluation data, scripts, and exact versions.

The automatic approval request to write `REVIEW.md` was rejected; the tool reported “approval request failed.”