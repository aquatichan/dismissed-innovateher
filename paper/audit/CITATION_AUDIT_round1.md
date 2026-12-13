# CITATION_AUDIT, round 1 (fresh Codex reviewer, read-only, zero prior context; model per local codex config)

I could not write `CITATION_AUDIT.md`: the workspace is read-only, and the automatic approval request for the file write failed. The audit is below.

**Verdict: PASS_WITH_FIXES.** All 61 cited keys have bibliography entries, and all 61 entries are cited. Several claims need narrower wording, some metadata need repair, and the clinical guidance and recent publications need source-level verification.

This was an offline plausibility audit. “Plausible” does not certify the complete author list, DOI, numerical results, or publication version. “Cannot confirm” does not mean a source is fabricated. Line numbers refer to `main.tex`.

| Key | Metadata verdict | Context verdict | Note |
|---|---|---|---|
| `nnoaham2012` | Plausible; exact metadata cannot confirm | Partial | Relevant to prediction; verify sample, predictors, AUC and bowel/bladder comparison. The table’s assertion that models “fail outside surgical cohorts” is too strong. |
| `nnoaham2011` | Plausible | Plausible | Ten-country quality-of-life and productivity claim fits. |
| `zondervan2020` | Plausible | Plausible | Review fits clinical-suspicion context. |
| `becker2022` | Plausible | Plausible | ESHRE guideline fits symptom-led diagnosis. |
| `hudelist2012` | Plausible | Plausible | Diagnostic delay in Austria and Germany. |
| `ballard2006` | Plausible | Plausible | Qualitative diagnosis experiences fit; verify quantitative delay claim. |
| `greene2009` | Plausible | Plausible | Diagnosis experiences fit; verify delay statistic. |
| `staal2016` | Plausible | Plausible | Netherlands diagnostic-delay study fits. |
| `hoffmann2001` | Plausible | Plausible | Gender bias in pain care fits. |
| `samulowitz2018` | Plausible | Plausible | Gendered norms and chronic pain fit. |
| `chen2008` | Plausible | Plausible | Analgesic disparity fits; disparity alone does not prove intent. |
| `carel2014` | **Fix title typo** | Plausible | “philosophial” should be “philosophical.” |
| `sebring2021` | Plausible | Plausible | Medical gaslighting analysis fits. |
| `acog760` | Incomplete authorship | Plausible | Add the issuing organization as corporate author. |
| `acog651` | Incomplete title and authorship | Plausible | Add the full vital-sign title and corporate author; verify DOI. |
| `agarwal2019` | Plausible | Plausible | Clinical diagnosis call fits. |
| `horne2022` | Plausible | Plausible | Diagnosis and management review fits. |
| `teede2023` | Plausible; version cannot confirm | Plausible with qualification | Check exact adolescent criteria and journal version; excess hair is a proxy, not automatically a confirmed criterion. |
| `pena2025` | Cannot confirm exact metadata or DOI | Plausible; verify details | Check cycle thresholds, exceptions, and adolescent criteria against the specified version. |
| `teede2026` | Cannot confirm publication or metadata | Cannot confirm | Verify the consensus, adoption status of the PMOS name, and one-in-eight figure. |
| `gibsonhelm2017` | **Likely year/version mismatch** | Plausible | 2016 appears to be online-first; verify the 2017 final issue and use consistent volume, pages, and year. |
| `rotterdam2004` | Plausible; corporate author needs bracing | Plausible with qualification | Adult criteria require two of three after exclusions; distinguish signs from confirmed criteria. |
| `ju2014` | Plausible | Partial | Dysmenorrhea prevalence does not establish prevalence of all pelvic symptoms or the causes of the worst symptoms. |
| `armour2021` | Plausible; numbers cannot confirm | Cannot confirm numerical details | Verify denominators, subgroup, percentages, and care-seeking wording. |
| `wong2011` | Plausible; numbers cannot confirm | Cannot confirm numerical details | Verify denominators and whether “treatment” means medical advice. |
| `epstein2017` | Plausible | Plausible; broad claim | Relevant tracking study; two papers alone do not establish “widely studied.” |
| `epstein2020` | Plausible; check publication type | Plausible | Check journal-style venue, article number, and DOI. |
| `li2010` | Plausible | Plausible | Stage-based personal informatics model fits. |
| `chung2016` | Plausible; title may be abbreviated | Partial | Boundary-negotiating artifacts are relevant; avoid presenting them as a necessary condition for usefulness. |
| `west2018` | Plausible | Plausible | Barriers to patient-generated data fit. |
| `shipp2020` | Plausible; check publication type | Plausible | Menstrual-app privacy policies fit. |
| `mehrnezhad2021` | Plausible | Plausible | Intimate fertility data fit. |
| `kleppmann2019` | Plausible | Partial | Local-first can include synchronization and cloud services; it does not necessarily mean data never leave the device. |
| `levy2019` | Plausible | Plausible; broad claim | Supports menstrual tracking research, not its breadth alone. |
| `matthews2017` | Title appears incomplete | Plausible | Verify full subtitle, authors, and DOI. |
| `chapman2001` | Plausible | Plausible with qualification | NegEx addresses negation; do not imply it alone handles experiencer and temporality. |
| `harkema2009` | Plausible | Plausible | ConText fits the distinctions and proposed scope handling. |
| `savova2010` | Plausible | Plausible | Check exactly which components cTAKES packages. |
| `wu2014` | Plausible | Plausible | Cross-corpus negation generalizability fits. |
| `zeng2006` | Plausible | Plausible | Consumer and professional terminology fits. |
| `hendrickx2024` | Cannot confirm exact year, volume, pages, or DOI | Plausible | Safety blockers are analogous to, but not necessarily a calibrated instance of, selective prediction. |
| `perez2023` | **Possible publication-version mismatch** | Partial | Verify the title, venue, DOI, and version. Relevance to artifacts in synthetic symptom notes needs specific support. |
| `ribeiro2020` | Plausible | Plausible | CheckList behavioral testing fits. |
| `dwork2015` | Plausible | Partial | Adaptive reuse can bias evaluation; “invalidates it” is too absolute, and the paper does not establish this project’s hash behavior. |
| `kapoor2023` | Plausible | Plausible | Leakage and reproducibility fit. |
| `amershi2019` | Plausible | Plausible | Uncertainty and correction fit. |
| `vancalster2019` | **Malformed author field** | Plausible | Van Calster should lead; place group attribution appropriately. |
| `ransohoff1978` | Plausible | Partial | Spectrum and selection bias warn performance may change; they do not prove transfer fails or that accuracy necessarily overstates performance. |
| `collins2015` | Plausible; clean up article number | Plausible | `g7594` is an article number. |
| `brandes2015` | Plausible | Partial | An oncology review supports evaluation in oncology, not “mostly in oncology” across all fields. |
| `bendifallah2022` | Plausible | Plausible | ML screening proposal fits. |
| `deal2010` | Plausible | Plausible | Validated endometriosis diary fits; check trial context. |
| `edgley2023` | Cannot confirm exact metadata or DOI | Plausible | Title fits digital endometriosis tracking review. |
| `silveira2026` | Cannot confirm publication or metadata | Cannot confirm | Verify publication status and contents. |
| `ortoleva2025` | Cannot confirm exact metadata or DOI | Partial | A published protocol is not itself proof of formal registration. |
| `nice73` | Plausible; version unspecified | Plausible; verify version | Identify the revision used and check symptom and referral wording. |
| `nice88` | Plausible; version unspecified | Plausible; verify version | Identify the revision used and check category mappings. |
| `kaggle_pcos` | Cannot confirm listing or provenance | Partial | A dataset listing does not establish that datasets are “widely used” for classifier demonstrations. |
| `geifman2017` | Plausible | Plausible | Distinguish proceedings and preprint versions; a reject option does not guarantee reliability for every rule. |
| `shopova2025` | Cannot confirm preprint metadata or later publication | Cannot confirm | Verify methods, arXiv ID, and version. |
| `li2026endoextract` | Cannot confirm preprint metadata or later publication | Cannot confirm | Verify arXiv ID, version, and human-in-the-loop details. |

The following sentences need correction, qualification, or additional sourcing:

- **Line 68:** “Symptom models fail outside surgical cohorts.” An in-cohort study plus a general spectrum-bias paper does not establish failure elsewhere. Say that external performance is uncertain and may differ.
- **Line 53:** “Diagnostic accuracy measured in a referred, surgically scheduled population does not transfer to self-selected users.” Qualify this as a generalizability concern. Likewise, line 199’s assertion that enriched-cohort accuracy “would overstate” user performance is not guaranteed.
- **Line 59:** “Reusing a held-out set after inspecting its errors invalidates it.” Specify that adapting the model to those errors compromises the set as an independent final test; controlled adaptive reuse is possible.
- **Line 55:** “Patient-generated data become useful in the clinic when they act as boundary-negotiating artifacts” overstates a qualitative framework as a necessity. The claims that prompt lists have been evaluated “mostly in oncology” and menstrual tracking is “widely studied” also need broader evidence or narrower wording.
- **Line 53:** “public PCOS datasets are widely used for classifier demonstrations” needs evidence of frequency; a dataset listing alone cannot establish it.
- **Line 108:** “A PMOS checklist (the renamed PCOS …)” requires verification of the 2026 source and the status of the proposed name.
- **Line 197:** “Irregular cycles and clinical hyperandrogenism are two of the three Rotterdam criteria, and the adolescent recommendations require both” simplifies the diagnostic rules. Distinguish cycle-history proxies, oligo/anovulation, clinical or biochemical hyperandrogenism, exclusions, and adolescent rules. The alleged circularity also depends on how this dataset’s labels were assigned, which the paper says is unverified.
- **Line 221:** “normal in the first year after the first period” could imply every cycle length is normal. Check the guideline’s exact qualification and boundaries.
- **Line 35:** “Menstrual and pelvic symptoms are common in young people … and the conditions behind the worst of them … are diagnosed late” goes beyond a dysmenorrhea prevalence review. Add evidence for pelvic symptoms and the severity–condition relationship, or narrow it.
- **Line 110:** “the screen cites the NICE advice to consider referral when first treatment is not effective” needs the exact NG73 recommendation and version. The paper itself says NICE paraphrases were not independently verified.
- **Line 37:** “A young person who has never seen those lists has no easy way to arrive with a history in that form” needs user-research evidence or framing as a design hypothesis.
- **Abstract:** “Young people with recurrent period or pelvic symptoms often wait years for a diagnosis, and many are told their symptoms are normal” generalizes across populations. Qualify it; whether the abstract itself needs citations depends on venue conventions.

The highest-priority fixes are to verify the clinical guideline versions and `teede2026`; narrow the overclaims above; verify the recent and preprint entries and the survey/model figures; then repair the identified bibliography fields and DOI mappings. The paper’s own experiment and software claims cannot be independently checked from the two supplied files alone.

**Uncited entries:** none. **Missing citation keys:** none. The count covers the supplied `main.tex` and `refs.bib`; included table files were not supplied.

The automatic approval request to write `CITATION_AUDIT.md` was rejected before the command could run, so no report file was created.