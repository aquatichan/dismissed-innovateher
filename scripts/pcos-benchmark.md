# Reproduce the clinical feature experiment

Use Python with NumPy and openpyxl. Download the public source files from [Kaggle](https://www.kaggle.com/datasets/prasoonkottarathil/polycystic-ovary-syndrome-pcos). This repository contains no patient-level rows or fitted model.

```sh
python3 -m pip install numpy openpyxl
python3 scripts/evaluate_pcos.py PCOS_data_without_infertility.xlsx --out src/research/pcos-results.json
```

The evaluator reads the workbook's `Full_new` sheet or its exported CSV. The committed aggregate gives the original workbook's SHA-256 for provenance. The fixed 75/25 split is stratified by recorded diagnosis and by age under 25 versus 25 and older. Numeric patient identifiers establish ordering and detect duplicates before splitting. They never enter the feature matrix. Only training rows determine median imputation and feature scaling.

The ablation compares the same L2 logistic-regression algorithm and the same holdout over history proxies, added lab values, and added ultrasound findings. The classifier uses a fixed 0.50 probability threshold. The paired bootstrap resamples held-out predictions within each diagnosis label. Its intervals describe sampling variability on this holdout and omit variability from refitting or external populations.

This benchmark uses one curated clinical dataset with unknown transportability. Labels may partially reflect ultrasound values, and the history columns are structured proxies unavailable in this exact form from a free-text diary. The youngest cohort member is 20. The under-25 holdout's size of 12 and six positive labels make its metrics unstable. This benchmark therefore provides no estimate of teen performance, symptom-note extraction, or clinical utility.
