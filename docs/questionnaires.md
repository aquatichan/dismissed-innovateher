# Official questionnaires

| Instrument | Original source | Status |
| --- | --- | --- |
| Women’s Health Symptom Survey (WHSS) | [WERF English questionnaire](https://www.ephect.org/couch/uploads/file/werf-whss-questionnaire-english.pdf) and [study methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC4197400/) | The source is public. Confirm digital reproduction terms, version and intended setting with the rights holder. |
| Endometriosis Health Profile (EHP-30) | [Oxford University Innovation](https://innovation.ox.ac.uk/licence-details/endometriosis-health-profile-ehp) and [eCOA licensing portal](https://process.innovation.ox.ac.uk/clinical) | Obtain the applicable electronic license and approved language version before packaging the instrument. |

The app links to both publishers and has no bundled copies of their questionnaire wording. Its separate guided history uses original prompts. The WHSS was developed in a surgical research setting, so its use and scoring for an appointment-prep audience would require separate evaluation.

## Open an electronic version

1. Obtain materials and permission covering the proposed language, electronic mode, users and distribution. Ask for the approved specification and migration or layout guidance.
2. Package only authorized material using [the fictional JSON example](instrument-example.json). Set `instrument`, `version`, `language`, `sourceUrl`, and `rightsReference` to the approved values. Keep prompts, option wording, labels and sequence as supplied.
3. Validate the rendition and skip paths against the canonical version with the instrument owner and project lead. The runner supports text, numeric bounds, one choice, multiple choices, ordered sections, and conditional items keyed to earlier options. If the approved version requires other controls, layout, validation, or more complex branching, extend and verify the runner before using it.
4. Choose **Questionnaires**, acknowledge the usage scope, and load the approved package locally. Test with all branches and missing responses. The response export includes stable item IDs, version, language, and the exact package’s SHA-256. The right to use this import flow does not authorize redistribution of the file.

Instrument forms and answers stay in the local questionnaire view. Responses can be exported as JSON. The runner has no scoring implementation or integration with the visit brief, vault or clinician links.
